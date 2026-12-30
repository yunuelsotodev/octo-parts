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
    <div className="h-auto w-full rounded-2xl p-2 shadow-[3px_3px_4px_1px] shadow-gray-300">
      <ProductImageGallery images={product.images} alt={product.name} />

      <div className="mt-2" onClick={() => onOpen?.(product.id)}>
        <div className="flex flex-row justify-between">
          <h4 className="text-2xl">{product.name}</h4>
          <h4 className="text-2xl text-green-700">
            {formatCurrency(product.price)}
          </h4>
        </div>
        <ul className="ml-6 list-disc">
          {product.brand ? (
            <li>
              <strong>Marca: </strong> <span>{product.brand}</span>
            </li>
          ) : null}
          {product.model ? (
            <li>
              <strong>Modelo: </strong> <span>{product.model}</span>
            </li>
          ) : null}
          {product.year ? (
            <li>
              <strong>Año: </strong> <span>{product.year}</span>
            </li>
          ) : null}
          {product.description ? (
            <li>
              <strong>Descripción: </strong> <span>{product.description}</span>
            </li>
          ) : null}
          {product.code ? (
            <li>
              <strong>Numero de parte: </strong> <span>{product.code}</span>
            </li>
          ) : null}
          <li>
            <strong>Disponibles: </strong>{" "}
            <strong className={product.stock > 0 ? "text-blue-500" : "text-red-500"}>
              {product.stock}
            </strong>
          </li>
        </ul>
      </div>

      <div className="flex flex-row items-center justify-between p-2 pb-0">
        <button
          type="button"
          className="flex flex-row items-center justify-center text-blue-400"
          onClick={() => onOpenSheet?.(product.id)}
        >
          Ver otros precios
          <ChevronDown className="size-4" />
        </button>
        <div className="flex flex-row items-center gap-2">
          <button
            type="button"
            aria-label="Compartir producto"
            className="rounded-full p-2 transition-all duration-100 active:bg-blue-300 active:text-amber-50"
          >
            <SquareArrowOutUpRight className="size-6" />
          </button>
          <button
            type="button"
            aria-label="Agregar al carrito"
            className="rounded-full p-2 transition-all duration-100 active:bg-blue-300 active:text-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onOpenSheetBottom?.(product.id)}
            disabled={product.stock <= 0}
          >
            <ShoppingCart className="size-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ProductCard);
