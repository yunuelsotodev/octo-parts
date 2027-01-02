import { Camera, CloudDownload } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { FieldError } from "@/shared/ui/field";
import type { JSX } from "react";
import type { UseFieldArrayRemove } from "react-hook-form";

interface NewImageField {
  fieldKey: string;
  id: string;
  file: File;
}

export type ExistingImage = Readonly<{
  id: string;
  url: string;
}>;

interface Props {
  inputFile: JSX.Element;
  capture?: JSX.Element;
  error: boolean;
  fields: NewImageField[];
  existFields?: readonly ExistingImage[];
  removeImage: UseFieldArrayRemove;
  handleRemoveImage: (value: string) => void;
}

export function CustomEmptyFile({
  inputFile,
  capture,
  error,
  fields,
  removeImage,
  existFields = [],
  handleRemoveImage,
}: Props) {
  const hasImages = fields.length > 0 || existFields.length > 0;

  return (
    <Empty
      className={`border ${error ? "border-solid border-red-500" : "border-dashed"}`}
    >
      {hasImages ? (
        <div className="flex flex-wrap gap-2">
          {fields.map((item, index) => (
            <div key={item.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={URL.createObjectURL(item.file)}
                alt={`Nueva imagen ${index + 1}`}
                className="h-20 w-20 rounded-md object-cover"
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-0 right-0 rounded-full bg-black/60 px-1 text-xs text-white"
              >
                x
              </button>
            </div>
          ))}
          {existFields.map((item, index) => (
            <div key={item.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={`Imagen ${index + 1}`}
                className="h-20 w-20 rounded-md object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemoveImage(item.id)}
                className="absolute top-0 right-0 rounded-full bg-black/60 px-1 text-xs text-white"
              >
                x
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyHeader className={error ? "text-red-500" : ""}>
          <EmptyMedia variant="icon">
            <CloudDownload />
          </EmptyMedia>
          <EmptyTitle>No hay imagen</EmptyTitle>
          <EmptyDescription className={error ? "text-red-500" : ""}>
            Sube la imagen de referencia para el producto.
          </EmptyDescription>
        </EmptyHeader>
      )}
      <EmptyContent className="relative">
        {inputFile}
        <Button variant="outline">Subir Imagenes</Button>
        {capture ? (
          <div>
            {capture}
            <Button variant="default">
              <Camera /> Tomar foto
            </Button>
          </div>
        ) : null}
      </EmptyContent>
      {error ? <FieldError>Revisa las imagenes del producto.</FieldError> : null}
    </Empty>
  );
}
