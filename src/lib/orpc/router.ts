import { implement } from "@orpc/server";
import {
  addCartItem,
  deleteCart,
  listCarts,
  sellCart,
  updateCart,
} from "@/features/cart/transport/cart.handler";
import {
  createBrand,
  createModel,
  listBrands,
  listModels,
} from "@/features/catalog/transport/catalog.handler";
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
} from "@/features/products/transport/product.handler";
import {
  createEstablishment,
  createPurchase,
  listEstablishments,
  listPurchases,
} from "@/features/purchases/transport/purchase.handler";
import { searchProducts } from "@/features/scraper/transport/scraper.handler";
import { getStatement } from "@/features/statements/transport/statement.handler";
import { appContract } from "./contract";
import type { AppContext } from "./context";

const os = implement(appContract).$context<AppContext>();

export const router = os.router({
  products: {
    list: listProducts,
    create: createProduct,
    update: updateProduct,
    delete: deleteProduct,
  },
  catalog: {
    brands: listBrands,
    models: listModels,
    createBrand,
    createModel,
  },
  cart: {
    list: listCarts,
    add: addCartItem,
    update: updateCart,
    delete: deleteCart,
    sell: sellCart,
  },
  purchases: {
    list: listPurchases,
    create: createPurchase,
    establishments: listEstablishments,
    createEstablishment,
  },
  scraper: {
    search: searchProducts,
  },
  statements: {
    get: getStatement,
  },
});

export type AppRouter = typeof router;
