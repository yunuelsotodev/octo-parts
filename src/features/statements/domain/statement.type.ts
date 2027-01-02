export type StatementPeriod = "week" | "month" | "year";

export type StatementRange = Readonly<{
  start: Date;
  end: Date;
}>;

export type StatementSaleItem = Readonly<{
  id: string;
  productId: string;
  productName: string;
  amount: number;
  price: number;
  subtotal: number;
}>;

export type StatementSale = Readonly<{
  id: string;
  name: string | null;
  total: number;
  soldAt: Date | null;
  items: readonly StatementSaleItem[];
}>;

export type StatementPurchase = Readonly<{
  id: string;
  description: string;
  productName: string | null;
  amount: number;
  price: number;
  total: number;
  purchasedAt: Date | null;
}>;

export type StatementSummary = Readonly<{
  period: StatementPeriod;
  start: Date;
  end: Date;
  totalSales: number;
  totalPurchases: number;
  balance: number;
  sales: readonly StatementSale[];
  purchases: readonly StatementPurchase[];
}>;
