export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const pad = (value: number): string => String(value).padStart(2, "0");

export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseDateKey = (value: string): Date | null => {
  if (!DATE_KEY_PATTERN.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
};

export const isDateKey = (value: string): boolean => parseDateKey(value) !== null;

export const getTodayDateKey = (): string => toDateKey(new Date());

const longDateFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const formatDateKeyLong = (value: string): string => {
  const date = parseDateKey(value);
  return date ? longDateFormatter.format(date) : value;
};

export const formatDateKeyShort = (value: string): string => {
  const date = parseDateKey(value);
  return date ? shortDateFormatter.format(date) : value;
};
