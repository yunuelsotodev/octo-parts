import { AwsClient } from "aws4fetch";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_FILE_SIZE,
} from "@/features/products/application/product.schema";
import type {
  ImageStorage,
  ImageUploadInput,
  UploadedImage,
} from "@/features/products/domain/image-storage.port";

const r2Client = new AwsClient({
  accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  service: "s3",
  region: "auto",
});

const endpoint = (process.env.R2_URL_ENDPOINT ?? "").replace(/\/$/, "");
const bucket = process.env.R2_BUCKET_NAME ?? "";
const publicUrl = (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, "");

const cleanFileName = (name: string): string =>
  name
    .replace(/\s+/g, "_")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const objectUrl = (key: string): string =>
  `${endpoint}/${bucket}/${encodeURIComponent(key)}`;

export const makeR2ImageStorage = (): ImageStorage =>
  Object.freeze({
    upload: async (input: ImageUploadInput): Promise<UploadedImage> => {
      if (
        !ACCEPTED_IMAGE_TYPES.includes(
          input.mimeType as (typeof ACCEPTED_IMAGE_TYPES)[number],
        )
      ) {
        throw new Error("INVALID_IMAGE_TYPE");
      }

      const buffer = Buffer.from(input.base64, "base64");

      if (buffer.byteLength > MAX_FILE_SIZE) {
        throw new Error("IMAGE_TOO_LARGE");
      }

      const shortName = cleanFileName(input.fileName);
      const key = `${input.id}-${shortName}`;

      const response = await r2Client.fetch(objectUrl(key), {
        method: "PUT",
        body: buffer,
        headers: { "Content-Type": input.mimeType },
      });

      if (!response.ok) {
        throw new Error(`R2_UPLOAD_FAILED_${response.status}`);
      }

      return {
        id: input.id,
        shortName,
        fullName: key,
        extension: input.mimeType,
        url: `${publicUrl}/${key}`,
      };
    },

    remove: async (key: string): Promise<void> => {
      const response = await r2Client.fetch(objectUrl(key), {
        method: "DELETE",
      });

      if (!response.ok && response.status !== 404) {
        throw new Error(`R2_DELETE_FAILED_${response.status}`);
      }
    },
  });
