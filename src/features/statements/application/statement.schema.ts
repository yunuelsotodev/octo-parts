import { z } from "zod";

export const statementPeriodSchema = z.enum(["week", "month", "year"]);

export const getStatementInputSchema = z.object({
  period: statementPeriodSchema.default("month"),
});

export const statementSaleItemOutputSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productName: z.string(),
  amount: z.number(),
  price: z.number(),
  subtotal: z.number(),
});

export const statementSaleOutputSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  total: z.number(),
  soldAt: z.date().nullable(),
  items: z.array(statementSaleItemOutputSchema),
});

export const statementPurchaseOutputSchema = z.object({
  id: z.string(),
  description: z.string(),
  productName: z.string().nullable(),
  amount: z.number(),
  price: z.number(),
  total: z.number(),
  purchasedAt: z.date().nullable(),
});

export const statementOutputSchema = z.object({
  period: statementPeriodSchema,
  start: z.date(),
  end: z.date(),
  totalSales: z.number(),
  totalPurchases: z.number(),
  balance: z.number(),
  sales: z.array(statementSaleOutputSchema),
  purchases: z.array(statementPurchaseOutputSchema),
});

export type GetStatementInput = z.infer<typeof getStatementInputSchema>;
