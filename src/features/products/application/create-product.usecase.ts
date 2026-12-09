import { Effect } from "effect";
import { ApplicationError } from "@/shared/application-error";
import type { UnitOfWork } from "@/shared/ports/unit-of-work.port";
import {
  buildProductSlug,
  normalizeCatalogValue,
} from "../domain/product.domain";
import type { ImageStorage } from "../domain/image-storage.port";
import type { ProductRepository } from "../domain/product.repository";
import { productToDto, type ProductDto } from "./product.dto";
import {
  createProductInputSchema,
  type CreateProductInput,
} from "./product.schema";

export type CreateProductDependencies = Readonly<{
  productRepo: ProductRepository;
  imageStorage: ImageStorage;
  uow: UnitOfWork;
}>;

export const makeCreateProductUseCase =
  (deps: CreateProductDependencies) =>
  (input: CreateProductInput): Effect.Effect<ProductDto, ApplicationError> =>
    Effect.gen(function* () {
      const dto = yield* Effect.try({
        try: () => createProductInputSchema.parse(input),
        catch: () =>
          new ApplicationError({
            code: "VALIDATION",
            message: "Los datos del producto son invalidos",
          }),
      });

      const uploadedImages = yield* Effect.forEach(
        dto.images,
        (image) =>
          Effect.tryPromise({
            try: () => deps.imageStorage.upload(image),
            catch: () =>
              new ApplicationError({
                code: "UPLOAD_FAILED",
                message: "No se pudieron subir las imagenes",
              }),
          }),
        { concurrency: 3 },
      );

      const created = yield* Effect.tryPromise({
        try: () =>
          deps.uow.execute((tx) =>
            deps.productRepo.create(
              {
                slug: buildProductSlug(dto.name),
                name: dto.name,
                model: normalizeCatalogValue(dto.model),
                year: dto.year ?? null,
                brand: normalizeCatalogValue(dto.brand),
                description: dto.description,
                stock: dto.stock,
                price: dto.price,
                code: normalizeCatalogValue(dto.code),
                images: uploadedImages,
              },
              tx,
            ),
          ),
        catch: () =>
          new ApplicationError({
            code: "INTERNAL",
            message: "No se pudo guardar el producto",
          }),
      });

      return productToDto(created);
    });
