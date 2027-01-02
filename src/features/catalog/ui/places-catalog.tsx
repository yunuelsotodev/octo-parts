"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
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
import type { Establishment } from "@/features/purchases/domain/purchase.type";
import { PlaceForm } from "./place-form";
import { matchesCatalogSearch } from "./search";

const toastOptions = { position: "top-center", richColors: true } as const;

export function PlacesCatalog() {
  const queryClient = useQueryClient();
  const [editingPlace, setEditingPlace] = useState<Establishment | null>(null);
  const [search, setSearch] = useState("");

  const placesQuery = useQuery(orpc.purchases.establishments.queryOptions());

  const deletePlaceMutation = useMutation(
    orpc.purchases.deleteEstablishment.mutationOptions({
      onSuccess: () => {
        toast.success("Lugar eliminado.", toastOptions);
        queryClient.invalidateQueries();
      },
      onError: (error) => toast.error(getErrorMessage(error), toastOptions),
    }),
  );

  if (!placesQuery.data) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const places = placesQuery.data;
  const filteredPlaces = places.filter((place) =>
    matchesCatalogSearch(search, [place.name, place.address]),
  );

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
          <h1 className="text-xl font-semibold">Lugares</h1>
        </div>

        <ModalAdd
          hideFooter
          button={
            <Button type="button" className="text-base">
              <Plus />
              Nuevo lugar
            </Button>
          }
          title="Agregar lugar"
          formBody={<PlaceForm />}
        />
      </section>

      <div className="mx-2 mb-2 shrink-0">
        <SearchInput
          placeholder="Buscar lugar o dirección"
          searchFunction={(value) => setSearch(value)}
          value={search}
          animate={false}
        />
      </div>

      <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
        {filteredPlaces.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {search.trim() ? "Sin resultados" : "No hay lugares"}
              </EmptyTitle>
              <EmptyDescription>
                {search.trim()
                  ? "No hay lugares que coincidan con la búsqueda."
                  : "Agrega tu primer lugar con el botón Nuevo lugar."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          filteredPlaces.map((place) => (
            <article
              key={place.id}
              className="flex w-full items-center justify-between gap-2 rounded-2xl p-3 shadow-[3px_3px_4px_1px] shadow-gray-300"
            >
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">
                  {place.name}
                </h2>
                <p className="flex items-start gap-1 text-xs text-muted-foreground">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" />
                  <span className="truncate">
                    {place.address || "Sin dirección"}
                  </span>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Editar ${place.name}`}
                  onClick={() => setEditingPlace(place)}
                >
                  <Pencil />
                  Editar
                </Button>
                <AlertDialogDelete
                  id={place.id}
                  title="¿Eliminar lugar?"
                  body={`Se eliminará el lugar "${place.name}". Los registros de compra que lo usen quedarán sin lugar.`}
                  onDelete={(id) => deletePlaceMutation.mutate({ id })}
                  button={
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      aria-label={`Eliminar ${place.name}`}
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

      {editingPlace ? (
        <ModalAdd
          open
          onOpenChange={(open) => {
            if (!open) setEditingPlace(null);
          }}
          hideFooter
          title="Editar lugar"
          formBody={<PlaceForm key={editingPlace.id} place={editingPlace} />}
        />
      ) : null}
    </main>
  );
}
