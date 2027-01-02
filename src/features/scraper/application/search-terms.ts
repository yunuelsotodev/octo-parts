export const getTerms = (
  name: string | null = "",
  model: string | null = "",
  brand: string | null = "",
  year: number | null | undefined,
): string[] => {
  const stringYear = year ? `${year}` : "";

  return [name, brand, model, stringYear]
    .filter((term): term is string => Boolean(term))
    .map((term) => term.replace(/\s+/g, "+").toLowerCase());
};
