import { base } from "@/lib/orpc/base";
import {
  getStatementInputSchema,
  statementOutputSchema,
} from "../application/statement.schema";

export const statementContract = {
  get: base
    .route({
      method: "GET",
      path: "/statements",
      summary: "Resumen de estados de cuenta",
      tags: ["Statements"],
    })
    .input(getStatementInputSchema)
    .output(statementOutputSchema),
};
