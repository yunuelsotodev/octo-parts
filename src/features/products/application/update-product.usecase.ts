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
  updateProductInputSchema,
  type UpdateProductInput,
} from "./product.schema";

export type UpdateProductDependencies = Readonly<{
  productRepo: ProductRepository;
  imageStorage: ImageStorage;
  uow: UnitOfWork;
}>;

export const makeUpdateProductUseCase =
  (deps: UpdateProductDependencies) =>
  (input: UpdateProductInput): Effect.Effect<ProductDto, ApplicationError> =>
    Effect.gen(function* () {
      const dto = yield* Effect.try({
        try: () => updateProductInputSchema.parse(input),
        catch: () =>
          new ApplicationError({
            code: "VALIDATION",
            message: "Los datos del producto son invalidos",
          }),
      });

      const existing = yield* Effect.tryPromise({
        try: () => deps.productRepo.findById(dto.id),
        catch: () =>
          new ApplicationError({
            code: "INTERNAL",
            message: "No se pudo consultar el producto",
          }),
      });

      if (!existing) {
        return yield* Effect.fail(
          new ApplicationError({
            code: "NOT_FOUND",
            message: "El producto no existe",
          }),
        );
      }

      const removeIds = new Set(dto.imageRemoves);
      const removedImages = existing.images.filter((image) =>
        removeIds.has(image.id),
      );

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

      const updated = yield* Effect.tryPromise({
        try: () =>
          deps.uow.execute((tx) =>
            deps.productRepo.update(
              {
                id: dto.id,
                slug: buildProductSlug(dto.name),
                name: dto.name,
                model: normalizeCatalogValue(dto.model),
                year: dto.year ?? null,
                brand: normalizeCatalogValue(dto.brand),
                description: dto.description,
                stock: dto.stock,
                price: dto.price,
                code: normalizeCatalogValue(dto.code),
                newImages: uploadedImages,
                removeImageIds: dto.imageRemoves,
              },
              tx,
            ),
          ),
        catch: () =>
          new ApplicationError({
            code: "INTERNAL",
            message: "No se pudo actualizar el producto",
          }),
      });

      yield* Effect.forEach(
        removedImages,
        (image) =>
          Effect.tryPromise({
            try: () => deps.imageStorage.remove(image.fullName),
            catch: () => new ApplicationError({ code: "INTERNAL", message: "" }),
          }).pipe(Effect.catchAll(() => Effect.void)),
        { concurrency: 3 },
      );

      return productToDto(updated);
    });
