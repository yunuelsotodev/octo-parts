export const getErrorMessage = (
  error: unknown,
  fallback = "Ocurrió un error, inténtalo de nuevo.",
): string => {
  if (error && typeof error === "object") {
    const candidate = error as { data?: unknown; message?: unknown };

    if (candidate.data && typeof candidate.data === "object") {
      const detail = (candidate.data as { detail?: unknown }).detail;

      if (typeof detail === "string" && detail.trim() !== "") {
        return detail;
      }
    }

    if (typeof candidate.message === "string" && candidate.message.trim() !== "") {
      return candidate.message;
    }
  }

  return fallback;
};
