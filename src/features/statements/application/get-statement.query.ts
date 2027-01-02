import type { StatementRepository } from "../domain/statement.repository";
import type {
  StatementPeriod,
  StatementRange,
  StatementSummary,
} from "../domain/statement.type";
import type { GetStatementInput } from "./statement.schema";

const roundMoney = (value: number): number =>
  Number(value.toFixed(2));

export const getStatementRange = (
  period: StatementPeriod,
  now: Date = new Date(),
): StatementRange => {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);

  if (period === "week") {
    const dayOfWeek = start.getDay();
    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    start.setDate(start.getDate() - daysSinceMonday);
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 7);
  } else if (period === "month") {
    start.setDate(1);
    end.setTime(start.getTime());
    end.setMonth(end.getMonth() + 1);
  } else {
    start.setMonth(0, 1);
    end.setTime(start.getTime());
    end.setFullYear(end.getFullYear() + 1);
  }

  return { start, end };
};

export const makeGetStatementQuery =
  (statementRepo: StatementRepository) =>
  async (input: GetStatementInput): Promise<StatementSummary> => {
    const period = input.period;
    const range = getStatementRange(period);

    const [sales, purchases] = await Promise.all([
      statementRepo.findSales(range),
      statementRepo.findPurchases(range),
    ]);

    const totalSales = roundMoney(
      sales.reduce((sum, sale) => sum + sale.total, 0),
    );
    const totalPurchases = roundMoney(
      purchases.reduce((sum, purchase) => sum + purchase.total, 0),
    );

    return {
      period,
      start: range.start,
      end: range.end,
      totalSales,
      totalPurchases,
      balance: roundMoney(totalSales - totalPurchases),
      sales,
      purchases,
    };
  };
