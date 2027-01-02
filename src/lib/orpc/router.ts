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
  deleteBrand,
  deleteModel,
  listBrands,
  listModels,
  updateBrand,
  updateModel,
} from "@/features/catalog/transport/catalog.handler";
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
  updateProductPrice,
} from "@/features/products/transport/product.handler";
import {
  createEstablishment,
  createPurchase,
  deleteEstablishment,
  deletePurchase,
  listEstablishments,
  listPurchases,
  updateEstablishment,
  updatePurchase,
} from "@/features/purchases/transport/purchase.handler";
import { searchProducts } from "@/features/scraper/transport/scraper.handler";
import { getStatement } from "@/features/statements/transport/statement.handler";
import {
  approveUser,
  changePassword,
  createUser,
  deleteUser,
  disableOwnTwoFactor,
  disableUserTwoFactor,
  enableOwnTwoFactor,
  enableUserTwoFactor,
  getOwnAccount,
  listActivity,
  listUsers,
  logLogin,
  requestAccount,
  restoreAccess,
  revokeAccess,
  updateOwnAccount,
  updateUser,
} from "@/features/users/transport/user-admin.handler";
import { appContract } from "./contract";
import type { AppContext } from "./context";

const os = implement(appContract).$context<AppContext>();

export const router = os.router({
  products: {
    list: listProducts,
    create: createProduct,
    update: updateProduct,
    updatePrice: updateProductPrice,
    delete: deleteProduct,
  },
  catalog: {
    brands: listBrands,
    models: listModels,
    createBrand,
    updateBrand,
    deleteBrand,
    createModel,
    updateModel,
    deleteModel,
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
    update: updatePurchase,
    delete: deletePurchase,
    establishments: listEstablishments,
    createEstablishment,
    updateEstablishment,
    deleteEstablishment,
  },
  scraper: {
    search: searchProducts,
  },
  statements: {
    get: getStatement,
  },
  users: {
    list: listUsers,
    listActivity,
    logLogin,
    requestAccount,
    account: getOwnAccount,
    updateAccount: updateOwnAccount,
    enableAccountTwoFactor: enableOwnTwoFactor,
    disableAccountTwoFactor: disableOwnTwoFactor,
    create: createUser,
    update: updateUser,
    changePassword,
    approve: approveUser,
    revokeAccess,
    restoreAccess,
    delete: deleteUser,
    enableTwoFactor: enableUserTwoFactor,
    disableTwoFactor: disableUserTwoFactor,
  },
});

export type AppRouter = typeof router;
