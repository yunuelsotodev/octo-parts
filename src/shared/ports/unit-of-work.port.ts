export type UnitOfWork = Readonly<{
  execute: <T>(fn: (tx: unknown) => Promise<T>) => Promise<T>;
}>;
