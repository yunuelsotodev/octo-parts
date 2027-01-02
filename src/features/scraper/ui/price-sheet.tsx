"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { Button } from "@/shared/ui/button";
import type { ProductDto } from "@/features/products/application/product.dto";
import { orpc } from "@/lib/orpc/client";
import { getErrorMessage } from "@/shared/lib/error-message";
import { formatCurrency } from "@/shared/lib/format-currency";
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

const parseScrapPrice = (value: string | null): number | null => {
  if (!value) return null;

  let cleaned = value.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return null;

  if (cleaned.includes(",") && cleaned.includes(".")) {
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    cleaned =
      lastComma > lastDot
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(",")) {
    const lastComma = cleaned.lastIndexOf(",");
    const decimals = cleaned.length - lastComma - 1;
    cleaned =
      decimals > 0 && decimals <= 2
        ? cleaned.replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(".")) {
    const parts = cleaned.split(".");
    if (parts.length > 2) {
      cleaned = parts.join("");
    }
  }

  cleaned = cleaned.replace(/[.,]+$/, "");
  const parsed = Number(cleaned);

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

export function PriceSheet({
  openButton,
  title,
  product,
  description,
  open = false,
  onOpenChange,
}: Props) {
  const queryClient = useQueryClient();
  const [fetched, setFetched] = useState<FetchedProducts | null>(null);
  const addScrapProduct = useScrapStore((state) => state.addProductScrapp);
  const cached = useScrapStore((state) =>
    product ? state.productsScrapp[product.id] : undefined,
  );

  const searchMutation = useMutation(orpc.scraper.search.mutationOptions());
  const searchAsync = searchMutation.mutateAsync;

  const updatePriceMutation = useMutation(
    orpc.products.updatePrice.mutationOptions({
      onSuccess: (_product, variables) => {
        toast.success(
          `Precio actualizado a ${formatCurrency(variables.price)}.`,
          { position: "top-center", richColors: true },
        );
        queryClient.invalidateQueries();
      },
      onError: (error) =>
        toast.error(getErrorMessage(error), {
          position: "top-center",
          richColors: true,
        }),
    }),
  );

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

          <div className="h-[55vh] overflow-x-hidden overflow-y-auto sm:h-[74vh]">
            <div className="flex flex-col gap-2">
              {product ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">
                    Precio actual del producto
                  </span>
                  <strong>{formatCurrency(product.price)}</strong>
                </div>
              ) : null}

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
                productsScrapp.map((scrap, index) => {
                  const parsedPrice = parseScrapPrice(scrap.price);
                  const isCurrentPrice =
                    product !== null &&
                    parsedPrice !== null &&
                    Math.abs(product.price - parsedPrice) < 0.005;

                  return (
                    <div
                      key={`${scrap.title?.trim()}-${index}`}
                      className="flex max-h-max min-h-20 w-full flex-col gap-1 border-b pb-2"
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="min-w-0 break-words">
                          Precio normal: ${scrap.price}
                        </strong>
                        {product && parsedPrice !== null ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="shrink-0"
                            disabled={
                              updatePriceMutation.isPending || isCurrentPrice
                            }
                            aria-label={`Establecer precio del producto en ${formatCurrency(parsedPrice)}`}
                            onClick={() =>
                              updatePriceMutation.mutate({
                                id: product.id,
                                price: parsedPrice,
                              })
                            }
                          >
                            <Check />
                            {isCurrentPrice
                              ? "Precio actual"
                              : "Usar este precio"}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })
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
