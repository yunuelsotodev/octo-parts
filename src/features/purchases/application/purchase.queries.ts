import type {
  ImageStorage,
  ImageUploadInput,
  UploadedImage,
} from "@/features/products/domain/image-storage.port";
import type { PurchaseRepository } from "../domain/purchase.repository";
import type {
  Establishment,
  NewProductData,
  PurchaseRecord,
  PurchaseSummary,
  UpdatePurchaseResult,
} from "../domain/purchase.type";
import type {
  CreateEstablishmentInput,
  CreatePurchaseInput,
  DeleteEstablishmentInput,
  DeletePurchaseInput,
  ListPurchasesInput,
  NewProductInput,
  UpdateEstablishmentInput,
  UpdatePurchaseInput,
} from "./purchase.schema";

const MAX_PRODUCT_IMAGES = 5;

const mapNewProduct = (
  input: NewProductInput | null | undefined,
): NewProductData | null => {
  if (!input) return null;

  return {
    name: input.name.trim(),
    brand: input.brand.trim() || null,
    model: input.model.trim() || null,
    year: input.year ?? null,
    description: input.description.trim() || null,
    code: input.code.trim() || null,
  };
};

export type PurchaseImageDependencies = Readonly<{
  imageStorage: ImageStorage;
}>;

const removeStorageImages = async (
  imageStorage: ImageStorage,
  keys: readonly string[],
): Promise<void> => {
  await Promise.allSettled(
    keys.map((key) => imageStorage.remove(key)),
  );
};

const uploadImages = async (
  imageStorage: ImageStorage,
  images: readonly ImageUploadInput[],
): Promise<UploadedImage[]> => {
  const uploaded: UploadedImage[] = [];

  try {
    for (const image of images) {
      uploaded.push(await imageStorage.upload(image));
    }
    return uploaded;
  } catch {
    await removeStorageImages(
      imageStorage,
      uploaded.map((image) => image.fullName),
    );
    throw new Error("UPLOAD_FAILED");
  }
};

export const makeListEstablishmentsQuery =
  (repo: PurchaseRepository) => (): Promise<readonly Establishment[]> =>
    repo.listEstablishments();

export const makeCreateEstablishmentUseCase =
  (repo: PurchaseRepository) =>
  (input: CreateEstablishmentInput): Promise<Establishment> =>
    repo.createEstablishment({
      name: input.name,
      address: input.address?.trim() || null,
    });

export const makeUpdateEstablishmentUseCase =
  (repo: PurchaseRepository) =>
  (input: UpdateEstablishmentInput): Promise<Establishment> =>
    repo.updateEstablishment({
      id: input.id,
      name: input.name,
      address: input.address?.trim() || null,
    });

export const makeDeleteEstablishmentUseCase =
  (repo: PurchaseRepository) =>
  (input: DeleteEstablishmentInput): Promise<{ id: string }> =>
    repo.removeEstablishment(input.id);

export type ListPurchasesResult = Readonly<{
  items: PurchaseRecord[];
  nextPage: number | null;
  summary: PurchaseSummary;
}>;

export const makeListPurchasesQuery =
  (repo: PurchaseRepository) =>
  async (input: ListPurchasesInput): Promise<ListPurchasesResult> => {
    const page = input.page ?? 1;
    const take = input.take ?? 10;
    const filters = {
      search: input.search?.trim() || undefined,
      type: input.type,
      from: input.from,
      to: input.to,
      placeId: input.placeId,
    };

    const [rows, summary] = await Promise.all([
      repo.list({
        filters,
        page,
        take,
      }),
      repo.summarize(filters),
    ]);

    const hasMore = rows.length > take;
    const items = hasMore ? rows.slice(0, take) : rows;

    return {
      items: [...items],
      nextPage: hasMore ? page + 1 : null,
      summary,
    };
  };

export type CreatePurchaseDependencies = Readonly<{
  purchaseRepo: PurchaseRepository;
  imageStorage: ImageStorage;
}>;

export const makeCreatePurchaseUseCase =
  (deps: CreatePurchaseDependencies) =>
  async (input: CreatePurchaseInput): Promise<PurchaseRecord> => {
    const placeId = input.placeId?.trim() || null;

    if (input.type === "producto") {
      const newProduct = mapNewProduct(input.newProduct);
      const existingImages =
        newProduct || !input.productId
          ? []
          : await deps.purchaseRepo.getProductImages(input.productId);
      const existingIds = new Set(existingImages.map((image) => image.id));
      const removeIds = newProduct
        ? []
        : input.imageRemoves.filter((id) => existingIds.has(id));

      if (
        existingImages.length - removeIds.length + input.images.length >
        MAX_PRODUCT_IMAGES
      ) {
        throw new Error("TOO_MANY_IMAGES");
      }

      const uploadedImages = await uploadImages(
        deps.imageStorage,
        input.images,
      );

      let created: PurchaseRecord;
      try {
        created = await deps.purchaseRepo.create({
          type: "producto",
          productId: newProduct ? "" : input.productId,
          newProduct,
          amount: input.amount,
          price: input.price,
          salePrice: input.salePrice,
          description: input.description.trim() || null,
          purchaseDate: input.purchaseDate,
          placeId,
          images: uploadedImages,
          imageRemoves: removeIds,
        });
      } catch (error) {
        await removeStorageImages(
          deps.imageStorage,
          uploadedImages.map((image) => image.fullName),
        );
        throw error;
      }

      return created;
    }

    return deps.purchaseRepo.create({
      type: "gasto",
      description: input.description,
      price: input.price,
      purchaseDate: input.purchaseDate,
      placeId,
    });
  };

export type UpdatePurchaseDependencies = Readonly<{
  purchaseRepo: PurchaseRepository;
  imageStorage: ImageStorage;
}>;

export const makeUpdatePurchaseUseCase =
  (deps: UpdatePurchaseDependencies) =>
  async (input: UpdatePurchaseInput): Promise<PurchaseRecord> => {
    const placeId = input.placeId?.trim() || null;

    const existingPurchase = await deps.purchaseRepo.findById(input.id);
    if (!existingPurchase) {
      throw new Error("PURCHASE_NOT_FOUND");
    }

    if (input.type === "producto") {
      const newProduct = mapNewProduct(input.newProduct);
      const existingImages =
        newProduct || !input.productId
          ? []
          : await deps.purchaseRepo.getProductImages(input.productId);
      const existingIds = new Set(existingImages.map((image) => image.id));
      const removeIds = newProduct
        ? []
        : input.imageRemoves.filter((id) => existingIds.has(id));

      if (
        existingImages.length - removeIds.length + input.images.length >
        MAX_PRODUCT_IMAGES
      ) {
        throw new Error("TOO_MANY_IMAGES");
      }

      const uploadedImages = await uploadImages(
        deps.imageStorage,
        input.images,
      );

      let result: UpdatePurchaseResult;
      try {
        result = await deps.purchaseRepo.update({
          id: input.id,
          type: "producto",
          productId: newProduct ? "" : input.productId,
          newProduct,
          amount: input.amount,
          price: input.price,
          salePrice: input.salePrice,
          description: input.description.trim() || null,
          purchaseDate: input.purchaseDate,
          placeId,
          images: uploadedImages,
          imageRemoves: removeIds,
        });
      } catch (error) {
        await removeStorageImages(
          deps.imageStorage,
          uploadedImages.map((image) => image.fullName),
        );
        throw error;
      }

      await removeStorageImages(deps.imageStorage, result.imageKeys);

      return result.purchase;
    }

    const result = await deps.purchaseRepo.update({
      id: input.id,
      type: "gasto",
      description: input.description,
      price: input.price,
      purchaseDate: input.purchaseDate,
      placeId,
    });
    await removeStorageImages(deps.imageStorage, result.imageKeys);
    return result.purchase;
  };

export type DeletePurchaseDependencies = Readonly<{
  purchaseRepo: PurchaseRepository;
  imageStorage: ImageStorage;
}>;

export const makeDeletePurchaseUseCase =
  (deps: DeletePurchaseDependencies) =>
  async (input: DeletePurchaseInput): Promise<{ id: string }> => {
    const result = await deps.purchaseRepo.remove(input.id);

    await removeStorageImages(deps.imageStorage, result.imageKeys);

    return { id: result.id };
  };
