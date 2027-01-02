import type { Cart } from "./cart.type";

export type AddCartItemData = Readonly<{
  cartName: string;
  productId: string;
  amount: number;
}>;

export type UpdateCartItemData = Readonly<{
  productId: string;
  amount: number;
  price: number;
}>;

export type UpdateCartData = Readonly<{
  id: string;
  name: string;
  items: readonly UpdateCartItemData[];
}>;

export type CartRepository = Readonly<{
  list: () => Promise<readonly Cart[]>;
  addItem: (data: AddCartItemData) => Promise<Cart>;
  updateCart: (data: UpdateCartData) => Promise<Cart>;
  deleteCart: (id: string) => Promise<void>;
  sellCart: (id: string) => Promise<Cart>;
}>;