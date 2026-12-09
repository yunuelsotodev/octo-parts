"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import type { ProductDto } from "@/features/products/application/product.dto";
import { orpc } from "@/lib/orpc/client";
import { getTerms } from "../application/search-terms";
import type { ProductScrapp } from "../domain/product-scrapp.type";
import { useScrapStore } from "../store/scrap.store";

interface Props {
  openButton?: React.ReactElement;
  title: string;
  description?: string;
  open?: boolean;
  product: ProductDto | null;
  onOpenChange: (value: boolean) => void;
}

const CACHE_TTL = 2 * 24 * 60 * 60 * 1000;

type FetchedProducts = Readonly<{
  productId: string;
  products: readonly ProductScrapp[];
}>;

export function PriceSheet({
  openButton,
  title,
  product,
  description,
  open = false,
  onOpenChange,
}: Props) {
  const [fetched, setFetched] = useState<FetchedProducts | null>(null);
  const addScrapProduct = useScrapStore((state) => state.addProductScrapp);
  const cached = useScrapStore((state) =>
    product ? state.productsScrapp[product.id] : undefined,
  );

  const searchMutation = useMutation(orpc.scraper.search.mutationOptions());
  const searchAsync = searchMutation.mutateAsync;

  const productId = product?.id;
  // Cache freshness is intentionally time-based; recompute on each open/render.
  const cachedProducts =
    // eslint-disable-next-line react-hooks/purity
    cached && Date.now() - cached.searchedAt < CACHE_TTL
      ? cached.products
      : null;

  const productsScrapp =
    fetched && fetched.productId === productId
      ? fetched.products
      : (cachedProducts ?? []);

  const loading =
    open &&
    Boolean(productId) &&
    searchMutation.isPending &&
    productsScrapp.length === 0;

  const terms = product
    ? getTerms(product.name, product.model, product.brand, product.year)
    : [];

  const listProviders = [
    {
      name: "Mercado Libre",
      url: `https://listado.mercadolibre.com.mx/${terms.join("-")}`,
      logo: "/assets/logo-mercadolibre.png",
    },
    {
      name: "Amazon",
      url: `https://www.amazon.com.mx/s?k=${terms.join("+")}`,
      logo: "/assets/logo-amazon.png",
    },
    {
      name: "Autozone",
      url: `https://www.autozone.com.mx/searchresult?searchText=${terms.join("+")}`,
      logo: "/assets/logo-autozone.jpg",
    },
  ];

  useEffect(() => {
    if (!open || !product) return;

    const cachedEntry = useScrapStore.getState().productsScrapp[product.id];

    if (cachedEntry && Date.now() - cachedEntry.searchedAt < CACHE_TTL) {
      return;
    }

    let cancelled = false;

    searchAsync({
      name: product.name,
      model: product.model,
      brand: product.brand,
      year: product.year,
    })
      .then((results) => {
        if (cancelled) return;

        setFetched({ productId: product.id, products: results });
        addScrapProduct(results, product.id);
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        console.error(error);
        toast.error("No se pudieron consultar los precios externos");
      });

    return () => {
      cancelled = true;
    };
  }, [open, product, addScrapProduct, searchAsync]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {openButton ? <SheetTrigger render={openButton} /> : null}

      <SheetContent>
        <SheetHeader className="pb-0">
          <SheetTitle className="text-xl">{title}</SheetTitle>
          <SheetDescription>
            Resultados de busqueda de <strong>{product?.name}</strong> puedes ir
            a las diferentes tiendas dando <strong>clic</strong> en los logos.
          </SheetDescription>
        </SheetHeader>

        <div className="px-4">
          <ul className="flex flex-row gap-2 text-[19px]">
            {listProviders.map((provider) => (
              <li key={provider.url}>
                <a
                  className="text-blue-400 underline"
                  href={provider.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Image
                    className="h-20 w-20 object-contain"
                    src={provider.logo}
                    alt={provider.name}
                    width={1000}
                    height={1000}
                  />
                </a>
              </li>
            ))}
          </ul>

          <h2 className="my-2">
            Los siguientes resultados son de <strong>Amazon</strong>
          </h2>

          <div className="h-[55vh] overflow-y-scroll sm:h-[74vh]">
            <div className="flex flex-col gap-2">
              {loading ? (
                <div className="flex flex-col gap-2">
                  {Array.from({ length: 10 }, (_, index) => (
                    <div
                      key={index}
                      className="h-20 w-[90%] animate-pulse rounded-2xl bg-gray-300"
                    />
                  ))}
                </div>
              ) : (
                productsScrapp.map((scrap, index) => (
                  <div
                    key={`${scrap.title?.trim()}-${index}`}
                    className="flex max-h-max min-h-20 w-full flex-col gap-1 border-b"
                  >
                    <div className="grid grid-cols-[30%_68%] items-center gap-1">
                      {scrap.image ? (
                        <Image
                          width={1000}
                          height={1000}
                          unoptimized
                          className="h-20 w-20 object-cover"
                          src={scrap.image}
                          alt={scrap.title ?? ""}
                        />
                      ) : null}
                      <a
                        href={scrap.url ?? ""}
                        className="text-wrap"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {scrap.title?.trim()}
                      </a>
                    </div>
                    <strong>Precio normal: ${scrap.price}</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {description ? (
          <p className="px-4 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
