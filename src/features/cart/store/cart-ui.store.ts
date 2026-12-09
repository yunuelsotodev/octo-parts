import { create } from "zustand";

type CartUiState = Readonly<{
  selectedCartName: string;
  setSelectedCartName: (name: string) => void;
}>;

export const useCartUiStore = create<CartUiState>()((set) => ({
  selectedCartName: "Nuevo carrito",
  setSelectedCartName: (name) => set({ selectedCartName: name }),
}));
