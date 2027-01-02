"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Layers, MapPin, Tags } from "lucide-react";
import { orpc } from "@/lib/orpc/client";
import { Spinner } from "@/shared/ui/spinner";

export function CatalogsPage() {
  const brandsQuery = useQuery(orpc.catalog.brands.queryOptions());
  const modelsQuery = useQuery(orpc.catalog.models.queryOptions());
  const placesQuery = useQuery(orpc.purchases.establishments.queryOptions());

  if (!brandsQuery.data || !modelsQuery.data || !placesQuery.data) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Spinner />
      </main>
    );
  }

  const catalogs = [
    {
      href: "/admin/catalogs/brands",
      name: "Marcas",
      description: `${brandsQuery.data.length} ${brandsQuery.data.length === 1 ? "marca registrada" : "marcas registradas"}`,
      icon: Tags,
    },
    {
      href: "/admin/catalogs/models",
      name: "Modelos",
      description: `${modelsQuery.data.length} ${modelsQuery.data.length === 1 ? "modelo registrado" : "modelos registrados"}`,
      icon: Layers,
    },
    {
      href: "/admin/catalogs/places",
      name: "Lugares",
      description: `${placesQuery.data.length} ${placesQuery.data.length === 1 ? "lugar registrado" : "lugares registrados"} · Ubicaciones usadas en compras`,
      icon: MapPin,
    },
  ];

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <section className="mx-2 my-2 flex shrink-0 items-center justify-between">
        <h1 className="text-xl font-semibold">Catálogos</h1>
      </section>

      <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-6">
        {catalogs.map(({ href, name, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex w-full items-center justify-between gap-3 rounded-2xl p-4 shadow-[3px_3px_4px_1px] shadow-gray-300 transition-colors hover:bg-muted/30 active:bg-muted/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted">
                <Icon className="size-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">{name}</h2>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </section>
    </main>
  );
}
