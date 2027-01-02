"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { AlertDialogDelete } from "@/shared/ui/alert-dialog-delete";
import { Button } from "@/shared/ui/button";
import { CustomSelect } from "@/shared/ui/custom-select";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { ModalAdd } from "@/shared/ui/modal-add";
import SearchInput from "@/shared/ui/search-input";
import { Spinner } from "@/shared/ui/spinner";
import type { ModelDto } from "../application/catalog.dto";
import { ModelForm } from "./model-form";
import { matchesCatalogSearch } from "./search";

const toastOptions = { position: "top-center", richColors: true } as const;

export function ModelsCatalog() {
  const queryClient = useQueryClient();
  const [editingModel, setEditingModel] = useState<ModelDto | null>(null);
  const [search, setSearch] = useState("");

  const brandsQuery = useQuery(orpc.catalog.brands.queryOptions());
  const modelsQuery = useQuery(orpc.catalog.models.queryOptions());

  const deleteModelMutation = useMutation(
    orpc.catalog.deleteModel.mutationOptions({
      onSuccess: () => {
        toast.success("Modelo eliminado.", toastOptions);
        queryClient.invalidateQueries();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  const updateModelMutation = useMutation(
    orpc.catalog.updateModel.mutationOptions({
      onSuccess: () => {
        toast.success("Marca del modelo actualizada.", toastOptions);
        queryClient.invalidateQueries();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  if (!brandsQuery.data || !modelsQuery.data) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const brands = brandsQuery.data;
  const models = modelsQuery.data;
  const brandNameById = new Map(brands.map((brand) => [brand.id, brand.name]));
  const brandOptions = [
    { value: "", label: "Sin marca" },
    ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
  ];
  const filteredModels = models.filter((model) => {
    const brandName = model.brandId
      ? brandNameById.get(model.brandId) ?? ""
      : "";
    return matchesCatalogSearch(search, [model.name, brandName]);
  });

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href="/admin/catalogs"
            aria-label="Volver a catálogos"
            className="flex size-8 items-center justify-center rounded-md hover:bg-muted"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-xl font-semibold">Modelos</h1>
        </div>

        <ModalAdd
          hideFooter
          button={
            <Button type="button" className="text-base">
              <Plus />
              Nuevo modelo
            </Button>
          }
          title="Agregar modelo"
          formBody={<ModelForm brands={brands} />}
        />
      </section>

      <div className="mx-2 mb-2 shrink-0">
        <SearchInput
          placeholder="Buscar modelo o marca"
          searchFunction={(value) => setSearch(value)}
          value={search}
          animate={false}
        />
      </div>

      <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
        {filteredModels.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {search.trim() ? "Sin resultados" : "No hay modelos"}
              </EmptyTitle>
              <EmptyDescription>
                {search.trim()
                  ? "No hay modelos o marcas que coincidan con la búsqueda."
                  : "Agrega tu primer modelo con el botón Nuevo modelo."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          filteredModels.map((model) => {
            const brandName = model.brandId
              ? brandNameById.get(model.brandId) ?? "Sin marca"
              : "Sin marca";

            return (
              <article
                key={model.id}
                className="flex w-full flex-col gap-2 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold">
                      {model.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">{brandName}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`Editar modelo ${model.name}`}
                      onClick={() => setEditingModel(model)}
                    >
                      <Pencil />
                      Editar
                    </Button>
                    <AlertDialogDelete
                      id={model.id}
                      title="¿Eliminar modelo?"
                      body={`Se eliminará el modelo "${model.name}".`}
                      onDelete={(id) => deleteModelMutation.mutate({ id })}
                      button={
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          aria-label={`Eliminar ${model.name}`}
                        >
                          <Trash2 />
                        </Button>
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-border pt-2">
                  <span className="shrink-0 text-xs text-muted-foreground">
                    Marca:
                  </span>
                  <CustomSelect
                    options={brandOptions}
                    title="Marcas"
                    value={model.brandId ?? ""}
                    onChange={(brandId) => {
                      if (!brandId || brandId === model.brandId) return;
                      const brand = brands.find((item) => item.id === brandId);
                      if (!brand) return;
                      updateModelMutation.mutate({
                        id: model.id,
                        modelName: model.name,
                        brandName: brand.name,
                      });
                    }}
                  />
                </div>
              </article>
            );
          })
        )}
      </section>

      {editingModel ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setEditingModel(null);
          }}
          hideFooter
          title="Editar modelo"
          formBody={
            <ModelForm
              key={editingModel.id}
              model={editingModel}
              brands={brands}
            />
          }
        />
      ) : null}
    </main>
  );
}
