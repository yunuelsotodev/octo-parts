import { implement } from "@orpc/server";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import type { AppContext } from "@/lib/orpc/context";
import { makeGetStatementQuery } from "../application/get-statement.query";
import { makeDrizzleStatementRepository } from "../infrastructure/drizzle-statement.repository";
import { statementContract } from "./statement.contract";

const statementRepo = makeDrizzleStatementRepository(db);
const getStatementQuery = makeGetStatementQuery(statementRepo);

const os = implement({ statements: statementContract }).$context<AppContext>();

const requireAdmin = os.middleware(async ({ context, next, errors }) => {
  const session = await auth.api.getSession({ headers: context.headers });

  if (!session) {
    throw errors.UNAUTHORIZED();
  }

  if ((session.user as { role?: string }).role !== "admin") {
    throw errors.FORBIDDEN();
  }

  return next();
});

export const getStatement = os.statements.get
  .use(requireAdmin)
  .handler(async ({ input }) => {
    const statement = await getStatementQuery(input);

    return {
      period: statement.period,
      start: statement.start,
      end: statement.end,
      totalSales: statement.totalSales,
      totalPurchases: statement.totalPurchases,
      balance: statement.balance,
      sales: statement.sales.map((sale) => ({
        id: sale.id,
        name: sale.name,
        total: sale.total,
        soldAt: sale.soldAt,
        items: sale.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.productName,
          amount: item.amount,
          price: item.price,
          subtotal: item.subtotal,
        })),
      })),
      purchases: statement.purchases.map((purchase) => ({
        id: purchase.id,
        description: purchase.description,
        productName: purchase.productName,
        amount: purchase.amount,
        price: purchase.price,
        total: purchase.total,
        purchasedAt: purchase.purchasedAt,
      })),
    };
  });
