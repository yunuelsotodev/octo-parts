export type ImageUploadInput = Readonly<{
  id: string;
  fileName: string;
  mimeType: string;
  base64: string;
}>;

export type UploadedImage = Readonly<{
  id: string;
  shortName: string;
  fullName: string;
  extension: string;
  url: string;
}>;

export type ImageStorage = Readonly<{
  upload: (input: ImageUploadInput) => Promise<UploadedImage>;
  remove: (key: string) => Promise<void>;
}>;
