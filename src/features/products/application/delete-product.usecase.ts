import { Effect } from "effect";
import { ApplicationError } from "@/shared/application-error";
import type { UnitOfWork } from "@/shared/ports/unit-of-work.port";
import type { ImageStorage } from "../domain/image-storage.port";
import type { ProductRepository } from "../domain/product.repository";
import {
  deleteProductInputSchema,
  type DeleteProductInput,
} from "./product.schema";

export type DeleteProductDependencies = Readonly<{
  productRepo: ProductRepository;
  imageStorage: ImageStorage;
  uow: UnitOfWork;
}>;

export const makeDeleteProductUseCase =
  (deps: DeleteProductDependencies) =>
  (input: DeleteProductInput): Effect.Effect<{ id: string }, ApplicationError> =>
    Effect.gen(function* () {
      const dto = yield* Effect.try({
        try: () => deleteProductInputSchema.parse(input),
        catch: () =>
          new ApplicationError({
            code: "VALIDATION",
            message: "El identificador del producto es invalido",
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

      yield* Effect.tryPromise({
        try: () =>
          deps.uow.execute((tx) => deps.productRepo.remove(dto.id, tx)),
        catch: () =>
          new ApplicationError({
            code: "INTERNAL",
            message: "No se pudo eliminar el producto",
          }),
      });

      yield* Effect.forEach(
        existing.images,
        (image) =>
          Effect.tryPromise({
            try: () => deps.imageStorage.remove(image.fullName),
            catch: () => new ApplicationError({ code: "INTERNAL", message: "" }),
          }).pipe(Effect.catchAll(() => Effect.void)),
        { concurrency: 3 },
      );

      return { id: dto.id };
    });
