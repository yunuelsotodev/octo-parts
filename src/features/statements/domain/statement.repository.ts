import type {
  StatementPurchase,
  StatementRange,
  StatementSale,
} from "./statement.type";

export type StatementRepository = Readonly<{
  findSales: (range: StatementRange) => Promise<readonly StatementSale[]>;
  findPurchases: (
    range: StatementRange,
  ) => Promise<readonly StatementPurchase[]>;
}>;
