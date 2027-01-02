export const normalizeCatalogSearch = (value: string): string =>
  value
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const tokenizeCatalogSearch = (value: string): string[] =>
  value
    .split(/\s+/)
    .map((term) =>
      normalizeCatalogSearch(
        term.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""),
      ),
    )
    .filter(Boolean);

export const matchesCatalogSearch = (
  query: string,
  fields: readonly (string | number | null | undefined)[],
): boolean => {
  const terms = tokenizeCatalogSearch(query);
  if (terms.length === 0) return true;

  const searchable = fields.map((field) =>
    normalizeCatalogSearch(String(field ?? "")),
  );

  return terms.every((term) =>
    searchable.some((field) => field.includes(term)),
  );
};
