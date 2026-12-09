export type CartItem = Readonly<{
  id: string;
  productId: string;
  productName: string;
  productImageUrl: string | null;
  amount: number;
  price: number;
}>;

export type Cart = Readonly<{
  id: string;
  name: string | null;
  total: number;
  createdAt: Date | null;
  updatedAt: Date | null;
  items: readonly CartItem[];
}>;
