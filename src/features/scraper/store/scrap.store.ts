import type { ProductScrapp } from "../domain/product-scrapp.type";

export type ScrapData = Readonly<{
  products: readonly ProductScrapp[];
  searchedAt: number;
}>;

type ScrapState = Readonly<{
  productsScrapp: Record<string, ScrapData>;
  addProductScrapp: (
    products: readonly ProductScrapp[],
    idProduct: string,
  ) => void;
  getScrappsById: (idProduct: string) => ScrapData | undefined;
}>;

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useScrapStore = create<ScrapState>()(
  persist(
    (set, get) => ({
      productsScrapp: {},

      addProductScrapp: (products, idProduct) => {
        set((state) => ({
          productsScrapp: {
            ...state.productsScrapp,
            [idProduct]: {
              products,
              searchedAt: Date.now(),
            },
          },
        }));
      },

      getScrappsById: (idProduct) => get().productsScrapp[idProduct],
    }),
    { name: "product-scrapp" },
  ),
);
