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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";
import { ModalAdd } from "@/shared/ui/modal-add";
import SearchInput from "@/shared/ui/search-input";
import { Spinner } from "@/shared/ui/spinner";
import type { BrandDto } from "../application/catalog.dto";
import { BrandEditForm } from "./brand-edit-form";
import { BrandForm } from "./brand-form";
import { matchesCatalogSearch } from "./search";

const toastOptions = { position: "top-center", richColors: true } as const;

export function BrandsCatalog() {
  const queryClient = useQueryClient();
  const [editingBrand, setEditingBrand] = useState<BrandDto | null>(null);
  const [search, setSearch] = useState("");

  const brandsQuery = useQuery(orpc.catalog.brands.queryOptions());

  const deleteBrandMutation = useMutation(
    orpc.catalog.deleteBrand.mutationOptions({
      onSuccess: () => {
        toast.success("Marca eliminada.", toastOptions);
        queryClient.invalidateQueries();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  if (!brandsQuery.data) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const brands = brandsQuery.data;
  const filteredBrands = brands.filter((brand) =>
    matchesCatalogSearch(search, [
      brand.name,
      ...brand.models.map((model) => model.name),
    ]),
  );

  const activeEditingBrand = editingBrand
    ? brands.find((brand) => brand.id === editingBrand.id) ?? editingBrand
    : null;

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
          <h1 className="text-xl font-semibold">Marcas</h1>
        </div>

        <ModalAdd
          hideFooter
          button={
            <Button type="button" className="text-base">
              <Plus />
              Nueva marca
            </Button>
          }
          title="Agregar marca"
          formBody={<BrandForm />}
        />
      </section>

      <div className="mx-2 mb-2 shrink-0">
        <SearchInput
          placeholder="Buscar marca o modelo"
          searchFunction={(value) => setSearch(value)}
          value={search}
          animate={false}
        />
      </div>

      <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
        {filteredBrands.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {search.trim() ? "Sin resultados" : "No hay marcas"}
              </EmptyTitle>
              <EmptyDescription>
                {search.trim()
                  ? "No hay marcas o modelos que coincidan con la búsqueda."
                  : "Agrega tu primera marca con el botón Nueva marca."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          filteredBrands.map((brand) => (
            <article
              key={brand.id}
              className="flex w-full items-center justify-between gap-2 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
            >
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">
                  {brand.name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {brand.models.length}{" "}
                  {brand.models.length === 1 ? "modelo" : "modelos"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Editar marca ${brand.name}`}
                  onClick={() => setEditingBrand(brand)}
                >
                  <Pencil />
                  Editar
                </Button>
                <AlertDialogDelete
                  id={brand.id}
                  title="¿Eliminar marca?"
                  body={
                    brand.models.length > 0
                      ? `Se eliminará la marca "${brand.name}" y sus ${brand.models.length} ${brand.models.length === 1 ? "modelo" : "modelos"}.`
                      : `Se eliminará la marca "${brand.name}".`
                  }
                  onDelete={(id) => deleteBrandMutation.mutate({ id })}
                  button={
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      aria-label={`Eliminar ${brand.name}`}
                    >
                      <Trash2 />
                    </Button>
                  }
                />
              </div>
            </article>
          ))
        )}
      </section>

      {activeEditingBrand ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setEditingBrand(null);
          }}
          hideFooter
          title="Editar marca"
          formBody={
            <BrandEditForm
              key={activeEditingBrand.id}
              brand={activeEditingBrand}
              brands={brands}
            />
          }
        />
      ) : null}
    </main>
  );
}
