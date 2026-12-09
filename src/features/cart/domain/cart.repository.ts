import type { Cart } from "./cart.type";

export type AddCartItemData = Readonly<{
  cartName: string;
  productId: string;
  amount: number;
}>;

export type CartRepository = Readonly<{
  list: () => Promise<readonly Cart[]>;
  addItem: (data: AddCartItemData) => Promise<Cart>;
}>;
