import { memo } from "react";
import { ChevronDown, ShoppingCart, SquareArrowOutUpRight } from "lucide-react";
import { formatCurrency } from "@/shared/lib/format-currency";
import type { ProductDto } from "../application/product.dto";
import { ProductImageGallery } from "./product-image-gallery";

interface Props {
  product: ProductDto;
  onOpen?: (value: string) => void;
  onOpenSheet?: (value: string) => void;
  onOpenSheetBottom?: (value: string) => void;
}

function ProductCard({
  product,
  onOpen,
  onOpenSheet,
  onOpenSheetBottom,
}: Props) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-background shadow-[3px_3px_4px_1px] shadow-gray-300">
      <ProductImageGallery images={product.images} alt={product.name} />

      <div className="flex flex-1 flex-col p-2" onClick={() => onOpen?.(product.id)}>
        <h4 className="line-clamp-2 text-sm font-semibold leading-tight">
          {product.name}
        </h4>
        <h4 className="mt-1 text-lg font-bold leading-none text-green-700">
          {formatCurrency(product.price)}
        </h4>
        <ul className="mt-1.5 flex flex-col gap-0.5 text-[11px] leading-tight text-muted-foreground">
          {product.brand ? (
            <li>
              <span className="font-semibold text-foreground">Marca: </span>
              {product.brand}
            </li>
          ) : null}
          {product.model ? (
            <li>
              <span className="font-semibold text-foreground">Modelo: </span>
              {product.model}
            </li>
          ) : null}
          {product.year ? (
            <li>
              <span className="font-semibold text-foreground">Año: </span>
              {product.year}
            </li>
          ) : null}
          {product.description ? (
            <li className="line-clamp-2">
              <span className="font-semibold text-foreground">
                Descripción:{" "}
              </span>
              {product.description}
            </li>
          ) : null}
          {product.code ? (
            <li className="truncate">
              <span className="font-semibold text-foreground">
                Numero de parte:{" "}
              </span>
              {product.code}
            </li>
          ) : null}
          <li>
            <span className="font-semibold text-foreground">Disponibles: </span>
            <strong
              className={
                product.stock > 0 ? "text-blue-500" : "text-red-500"
              }
            >
              {product.stock}
            </strong>
          </li>
        </ul>
      </div>

      <div className="mt-auto flex items-center justify-between gap-1 px-1.5 pb-1.5">
        <button
          type="button"
          className="flex min-w-0 items-center gap-0.5 text-[11px] text-blue-400"
          onClick={() => onOpenSheet?.(product.id)}
        >
          <span className="truncate">Ver otros precios</span>
          <ChevronDown className="size-3.5 shrink-0" />
        </button>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            aria-label="Compartir producto"
            className="rounded-full p-1 transition-all duration-100 active:bg-blue-300 active:text-amber-50"
          >
            <SquareArrowOutUpRight className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Agregar al carrito"
            className="rounded-full p-1 transition-all duration-100 active:bg-blue-300 active:text-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onOpenSheetBottom?.(product.id)}
            disabled={product.stock <= 0}
          >
            <ShoppingCart className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ProductCard);
