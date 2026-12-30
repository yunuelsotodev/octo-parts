import type { Cart, CartItem, CartStatus } from "../domain/cart.type";
import type { CartRepository } from "../domain/cart.repository";
import type {
  AddCartItemInput,
  DeleteCartInput,
  SellCartInput,
  UpdateCartInput,
} from "./cart.schema";

export type CartItemDto = Readonly<CartItem>;

export type CartDto = Readonly<{
  id: string;
  name: string | null;
  total: number;
  status: CartStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
  items: CartItemDto[];
}>;

export const cartToDto = (cart: Cart): CartDto => ({
  id: cart.id,
  name: cart.name,
  total: cart.total,
  status: cart.status,
  createdAt: cart.createdAt,
  updatedAt: cart.updatedAt,
  items: cart.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.productName,
    productImageUrl: item.productImageUrl,
    productStock: item.productStock,
    amount: item.amount,
    price: item.price,
  })),
});

export const makeListCartsQuery =
  (cartRepo: CartRepository) => async (): Promise<{ items: CartDto[] }> => {
    const carts = await cartRepo.list();
    return { items: carts.map(cartToDto) };
  };

export const makeAddCartItemUseCase =
  (cartRepo: CartRepository) =>
  async (input: AddCartItemInput): Promise<CartDto> => {
    const cart = await cartRepo.addItem({
      cartName: input.cartName,
      productId: input.productId,
      amount: input.amount,
    });

    return cartToDto(cart);
  };

export const makeUpdateCartUseCase =
  (cartRepo: CartRepository) =>
  async (input: UpdateCartInput): Promise<CartDto> => {
    const cart = await cartRepo.updateCart({
      id: input.id,
      name: input.name,
      items: input.items,
    });

    return cartToDto(cart);
  };

export const makeDeleteCartUseCase =
  (cartRepo: CartRepository) =>
  async (input: DeleteCartInput): Promise<{ id: string }> => {
    await cartRepo.deleteCart(input.id);
    return { id: input.id };
  };

export const makeSellCartUseCase =
  (cartRepo: CartRepository) =>
  async (input: SellCartInput): Promise<CartDto> => {
    const cart = await cartRepo.sellCart(input.id);
    return cartToDto(cart);
  };
