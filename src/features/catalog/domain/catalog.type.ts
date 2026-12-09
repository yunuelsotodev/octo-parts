export type Brand = Readonly<{
  id: string;
  name: string;
}>;

export type Model = Readonly<{
  id: string;
  name: string;
  brandId: string | null;
}>;

export type BrandWithModels = Brand &
  Readonly<{
    models: readonly Model[];
  }>;
