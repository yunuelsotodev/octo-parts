import { cartContract } from "@/features/cart/transport/cart.contract";
import { catalogContract } from "@/features/catalog/transport/catalog.contract";
import { productContract } from "@/features/products/transport/product.contract";
import { scraperContract } from "@/features/scraper/transport/scraper.contract";
import { statementContract } from "@/features/statements/transport/statement.contract";

export const appContract = {
  products: productContract,
  catalog: catalogContract,
  cart: cartContract,
  scraper: scraperContract,
  statements: statementContract,
};
