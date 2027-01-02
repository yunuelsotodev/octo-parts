"use client";

import { useCallback, useState } from "react";
import type { BrandDto, ModelDto } from "@/features/catalog/application/catalog.dto";
import { AddProductCart } from "@/features/cart/ui/add-product-cart";
import { PriceSheet } from "@/features/scraper/ui/price-sheet";
import { ModalAdd } from "@/shared/ui/modal-add";
import SheetCustom from "@/shared/ui/sheet-custom";
import type { Option } from "@/shared/types/option";
import type { ProductDto } from "../application/product.dto";
import ProductCard from "./product-card";
import { ProductForm } from "./product-form";

interface Props {
  products: readonly ProductDto[];
  brands: readonly BrandDto[];
  models: readonly ModelDto[];
  years: readonly Option[];
}

export function ProductList({ products, brands, models, years }: Props) {
  const [open, setOpen] = useState(false);
  const [openSheet, setOpenSheet] = useState(false);
  const [openSheetBottom, setOpenSheetBottom] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = products.find((product) => product.id === selectedId) ?? null;

  const handleOpen = useCallback((id: string) => {
    setSelectedId(id);
    setOpen(true);
  }, []);

  const handleOpenSheet = useCallback((id: string) => {
    setSelectedId(id);
    setOpenSheet(true);
  }, []);

  const handleOpenSheetBottom = useCallback((id: string) => {
    setSelectedId(id);
    setOpenSheetBottom(true);
  }, []);

  const handleCartAdded = useCallback(() => {
    setOpenSheetBottom(false);
  }, []);

  return (
    <>
      <div className="grid grid-cols-2 items-stretch gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <ProductCard
            product={product}
            key={product.id}
            onOpen={handleOpen}
            onOpenSheet={handleOpenSheet}
            onOpenSheetBottom={handleOpenSheetBottom}
          />
        ))}
      </div>

      <ModalAdd
        open={open}
        onOpenChange={setOpen}
        title="Editar producto"
        formBody={
          <ProductForm
            key={selectedId ?? "edit"}
            product={selected ?? undefined}
            brands={brands}
            models={models}
            years={years}
          />
        }
      />

      <PriceSheet
        open={openSheet}
        title="Lista de precios"
        product={selected}
        onOpenChange={setOpenSheet}
      />

      <SheetCustom
        title="Selecciona carrito y agrega"
        side="bottom"
        initialFocus={false}
        contentClassName="max-h-[90dvh]"
        body={
          <AddProductCart
            key={selectedId ?? "cart"}
            product={selected}
            onAdded={handleCartAdded}
          />
        }
        open={openSheetBottom}
        onOpenChange={setOpenSheetBottom}
      />
    </>
  );
}
