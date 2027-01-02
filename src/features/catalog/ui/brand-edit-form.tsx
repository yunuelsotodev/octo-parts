"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { DialogClose } from "@/shared/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import type { BrandDto, ModelDto } from "../application/catalog.dto";
import { ModelForm } from "./model-form";

interface Props {
  brand: BrandDto;
  brands: readonly BrandDto[];
  onSuccess?: () => void;
}

const toastOptions = { position: "top-center", richColors: true } as const;

export function BrandEditForm({ brand, brands, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(brand.name);
  const [error, setError] = useState("");
  const [addingModel, setAddingModel] = useState(false);
  const [editingModel, setEditingModel] = useState<ModelDto | null>(null);
  const [modelsOpen, setModelsOpen] = useState(false);

  const updateBrandMutation = useMutation(
    orpc.catalog.updateBrand.mutationOptions({
      onSuccess: () => {
        toast.success("Marca actualizada.", toastOptions);
        queryClient.invalidateQueries();
        onSuccess?.();
      },
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const deleteModelMutation = useMutation(
    orpc.catalog.deleteModel.mutationOptions({
      onSuccess: () => {
        toast.success("Modelo eliminado.", toastOptions);
        queryClient.invalidateQueries();
      },
      onError: (mutationError) =>
        toast.error(getErrorMessage(mutationError), toastOptions),
    }),
  );

  const isPending = updateBrandMutation.isPending;

  const handleSaveBrand = () => {
    const trimmed = name.trim();

    if (!trimmed) {
      setError("El nombre de la marca es obligatorio");
      return;
    }

    setError("");
    updateBrandMutation.mutate({ id: brand.id, name: trimmed });
  };

  return (
    <div className="flex flex-col gap-4">
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="brand-name">Nombre</FieldLabel>
        <Input
          id="brand-name"
          placeholder="Ej. Dodge"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError("");
          }}
          aria-invalid={error ? true : undefined}
        />
        {error ? <FieldError>*{error}</FieldError> : null}
      </Field>

      <div className="border-t border-border pt-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={modelsOpen}
            aria-controls={`brand-models-${brand.id}`}
            onClick={() => setModelsOpen((prev) => !prev)}
            className="flex cursor-pointer items-center gap-1 text-sm font-medium"
          >
            <ChevronDown
              className={`size-4 transition-transform ${modelsOpen ? "rotate-180" : ""}`}
            />
            Modelos ({brand.models.length})
          </button>
          {!addingModel && !editingModel ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setModelsOpen(true);
                setAddingModel(true);
              }}
            >
              <Plus />
              Agregar modelo
            </Button>
          ) : null}
        </div>

        {modelsOpen ? (
          <div id={`brand-models-${brand.id}`} className="mt-2">
            {addingModel ? (
              <div className="mb-2 rounded-md border border-input p-3">
                <p className="mb-3 text-sm font-medium">Nuevo modelo</p>
                <ModelForm
                  brands={brands}
                  defaultBrandName={brand.name}
                  onSuccess={() => setAddingModel(false)}
                  onCancel={() => setAddingModel(false)}
                />
              </div>
            ) : null}

            {editingModel ? (
              <div className="mb-2 rounded-md border border-input p-3">
                <p className="mb-3 text-sm font-medium">Editar modelo</p>
                <ModelForm
                  key={editingModel.id}
                  model={editingModel}
                  brands={brands}
                  onSuccess={() => setEditingModel(null)}
                  onCancel={() => setEditingModel(null)}
                />
              </div>
            ) : null}

            {brand.models.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin modelos</p>
            ) : (
              <ul className="flex flex-col">
                {brand.models.map((model) => (
                  <li
                    key={model.id}
                    className="flex items-center justify-between gap-2 py-1"
                  >
                    <span className="truncate text-sm">{model.name}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        aria-label={`Editar modelo ${model.name}`}
                        onClick={() => {
                          setAddingModel(false);
                          setEditingModel(model);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <AlertDialogDelete
                        id={model.id}
                        title="¿Eliminar modelo?"
                        body={`Se eliminará el modelo "${model.name}".`}
                        onDelete={(id) => deleteModelMutation.mutate({ id })}
                        button={
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="destructive"
                            aria-label={`Eliminar modelo ${model.name}`}
                          >
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          className="w-full"
          disabled={isPending}
          onClick={handleSaveBrand}
        >
          {isPending ? (
            <>
              <Spinner />
              Guardando marca
            </>
          ) : (
            "Guardar marca"
          )}
        </Button>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isPending}
            >
              Cancelar
            </Button>
          }
        />
      </div>
    </div>
  );
}
