import { Effect } from "effect";
import { ApplicationError } from "@/shared/application-error";
import type { UnitOfWork } from "@/shared/ports/unit-of-work.port";
import type { ProductRepository } from "../domain/product.repository";
import { productToDto, type ProductDto } from "./product.dto";
import {
  updateProductPriceInputSchema,
  type UpdateProductPriceInput,
} from "./product.schema";

export type UpdateProductPriceDependencies = Readonly<{
  productRepo: ProductRepository;
  uow: UnitOfWork;
}>;

export const makeUpdateProductPriceUseCase =
  (deps: UpdateProductPriceDependencies) =>
  (
    input: UpdateProductPriceInput,
  ): Effect.Effect<ProductDto, ApplicationError> =>
    Effect.gen(function* () {
      const dto = yield* Effect.try({
        try: () => updateProductPriceInputSchema.parse(input),
        catch: () =>
          new ApplicationError({
            code: "VALIDATION",
            message: "El precio del producto es invalido",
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

      const updated = yield* Effect.tryPromise({
        try: () =>
          deps.uow.execute((tx) =>
            deps.productRepo.update(
              {
                id: existing.id,
                slug: existing.slug,
                name: existing.name,
                model: existing.model,
                year: existing.year,
                brand: existing.brand,
                description: existing.description,
                stock: existing.stock,
                price: dto.price,
                code: existing.code,
                newImages: [],
                removeImageIds: [],
              },
              tx,
            ),
          ),
        catch: () =>
          new ApplicationError({
            code: "INTERNAL",
            message: "No se pudo actualizar el precio del producto",
          }),
      });

      return productToDto(updated);
    });
