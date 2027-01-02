"use client";

import { FilterX } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { ComboboxMultiple } from "@/shared/ui/combobox-multiple";
import { DebouncedInput } from "@/shared/ui/debounced-input";
import { Field } from "@/shared/ui/field";
import SearchInput from "@/shared/ui/search-input";
import type { BrandDto, ModelDto } from "@/features/catalog/application/catalog.dto";
import { toOptionalNumber } from "@/shared/lib/product-filters";
import type { Option } from "@/shared/types/option";
import type { ProductFilters as ProductFiltersType } from "@/shared/types/product-filters";

interface Props {
  years: readonly Option[];
  models: readonly ModelDto[];
  brands: readonly BrandDto[];
  filters: ProductFiltersType;
  onFiltersChange: (patch: Partial<ProductFiltersType>) => void;
  onClear: () => void;
}

export function ProductFilters({
  years,
  models,
  brands,
  filters,
  onFiltersChange,
  onClear,
}: Props) {
  const modelList: Option[] = models.map((model) => ({
    label: model.name,
    value: model.name,
  }));

  const brandList: Option[] = brands.map((brand) => ({
    value: brand.name,
    label: brand.name,
  }));

  return (
    <div className="mb-5 flex flex-col gap-4 px-2">
      <div className="flex flex-row justify-between gap-2">
        <Field>
          <ComboboxMultiple
            options={brandList}
            emptyValue="No hay marca"
            placeholder="Por marca"
            selected={[...filters.brands]}
            handleChange={(value) => onFiltersChange({ brands: value })}
            name="brands"
          />
        </Field>
      </div>
      <div className="flex flex-row justify-between gap-2">
        <Field>
          <ComboboxMultiple
            options={modelList}
            emptyValue="No hay modelo"
            placeholder="Por modelo"
            selected={[...filters.models]}
            handleChange={(value) => onFiltersChange({ models: value })}
            name="models"
          />
        </Field>
      </div>
      <div className="flex flex-row justify-between gap-2">
        <Field>
          <ComboboxMultiple
            options={[...years]}
            emptyValue="No hay año"
            placeholder="Por año"
            selected={filters.years.map((year) => `${year}`)}
            handleChange={(value) =>
              onFiltersChange({
                years: value
                  .map((year) => Number(year))
                  .filter(Number.isFinite),
              })
            }
            name="years"
          />
        </Field>
      </div>
      <div className="flex flex-row justify-between gap-2">
        <Field>
          <DebouncedInput
            type="number"
            placeholder="Precio mayor a"
            value={
              filters.minPrice !== undefined ? `${filters.minPrice}` : ""
            }
            onValueChange={(value) =>
              onFiltersChange({ minPrice: toOptionalNumber(value) })
            }
          />
        </Field>
        <Field>
          <DebouncedInput
            type="number"
            placeholder="Precio menor a"
            value={
              filters.maxPrice !== undefined ? `${filters.maxPrice}` : ""
            }
            onValueChange={(value) =>
              onFiltersChange({ maxPrice: toOptionalNumber(value) })
            }
          />
        </Field>
      </div>
      <div className="flex flex-row justify-between gap-2">
        <Field>
          <DebouncedInput
            type="number"
            placeholder="Cantidad en stock mayor a"
            value={
              filters.minStock !== undefined ? `${filters.minStock}` : ""
            }
            onValueChange={(value) =>
              onFiltersChange({ minStock: toOptionalNumber(value) })
            }
          />
        </Field>
        <Field>
          <DebouncedInput
            type="number"
            placeholder="Cantidad en stock menor a"
            value={
              filters.maxStock !== undefined ? `${filters.maxStock}` : ""
            }
            onValueChange={(value) =>
              onFiltersChange({ maxStock: toOptionalNumber(value) })
            }
          />
        </Field>
      </div>
      <SearchInput
        placeholder="Buscar producto"
        searchFunction={(value) => onFiltersChange({ search: value })}
        animate={false}
        value={filters.search}
      />
      <Field>
        <Button type="button" onClick={onClear}>
          <FilterX className="size-5" />
          Eliminar filtros
        </Button>
      </Field>
    </div>
  );
}
