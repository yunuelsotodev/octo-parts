import { cartContract } from "@/features/cart/transport/cart.contract";
import { catalogContract } from "@/features/catalog/transport/catalog.contract";
import { productContract } from "@/features/products/transport/product.contract";
import { purchaseContract } from "@/features/purchases/transport/purchase.contract";
import { scraperContract } from "@/features/scraper/transport/scraper.contract";
import { statementContract } from "@/features/statements/transport/statement.contract";
import { userAdminContract } from "@/features/users/transport/user-admin.contract";

export const appContract = {
  products: productContract,
  catalog: catalogContract,
  cart: cartContract,
  purchases: purchaseContract,
  scraper: scraperContract,
  statements: statementContract,
  users: userAdminContract,
};
