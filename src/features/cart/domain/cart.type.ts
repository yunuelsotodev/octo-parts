export type CartItem = Readonly<{
  id: string;
  productId: string;
  productName: string;
  productImageUrl: string | null;
  productStock: number;
  amount: number;
  price: number;
}>;

export type CartStatus = "no_vendido" | "vendido";

export type Cart = Readonly<{
  id: string;
  name: string | null;
  total: number;
  status: CartStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
  items: readonly CartItem[];
}>;
