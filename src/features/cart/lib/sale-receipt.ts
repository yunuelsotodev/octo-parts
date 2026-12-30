import { formatCurrency } from "@/shared/lib/format-currency";
import type { CartDto } from "../application/cart.queries";

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short",
  timeStyle: "short",
});

const getCssColor = (variable: string, fallback: string): string => {
  if (typeof window === "undefined") return fallback;

  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim();

  return value || fallback;
};

const formatSaleDate = (value: Date | null): string => {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Sin fecha" : dateFormatter.format(date);
};

const truncateText = (
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string => {
  if (context.measureText(text).width <= maxWidth) return text;

  let truncated = text;
  while (truncated.length > 1) {
    truncated = truncated.slice(0, -1);
    if (context.measureText(`${truncated}…`).width <= maxWidth) {
      return `${truncated}…`;
    }
  }

  return truncated;
};

const drawRoundedRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.closePath();
};

export const generateSaleReceiptBlob = (cart: CartDto): Promise<Blob> => {
  const width = 900;
  const padding = 48;
  const rowHeight = 64;
  const height = 390 + Math.max(cart.items.length, 1) * 90 + 140;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    return Promise.reject(new Error("CANVAS_NOT_SUPPORTED"));
  }

  const foreground = getCssColor("--foreground", "#171717");
  const background = getCssColor("--background", "#ffffff");
  const primary = getCssColor("--primary", "#171717");
  const primaryForeground = getCssColor("--primary-foreground", "#fafafa");
  const success = getCssColor("--success", "#16a34a");
  const muted = getCssColor("--muted-foreground", "#737373");
  const border = getCssColor("--border", "#e5e5e5");
  const fontFamily = "Arial, Helvetica, sans-serif";

  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  // Header
  context.fillStyle = primary;
  context.fillRect(0, 0, width, 124);
  context.fillStyle = primaryForeground;
  context.textBaseline = "middle";
  context.font = `700 28px ${fontFamily}`;
  context.fillText("OCTO PARTS", padding, 44);
  context.font = `500 22px ${fontFamily}`;
  context.fillText("Comprobante de venta", padding, 86);

  // Cart name and date
  context.fillStyle = foreground;
  context.font = `700 40px ${fontFamily}`;
  const cartName = truncateText(
    context,
    cart.name?.trim() || "Sin nombre",
    width - padding * 2,
  );
  context.fillText(cartName, padding, 186);

  context.fillStyle = muted;
  context.font = `400 20px ${fontFamily}`;
  context.fillText(formatSaleDate(cart.createdAt), padding, 230);

  // Table header
  let y = 286;
  const productX = padding;
  const amountX = 500;
  const unitPriceX = 690;
  const subtotalX = width - padding;

  context.fillStyle = muted;
  context.font = `600 18px ${fontFamily}`;
  context.textAlign = "left";
  context.fillText("Producto", productX, y);
  context.textAlign = "right";
  context.fillText("Cant.", amountX, y);
  context.fillText("Precio", unitPriceX, y);
  context.fillText("Importe", subtotalX, y);

  y += 22;
  context.strokeStyle = border;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(padding, y);
  context.lineTo(width - padding, y);
  context.stroke();

  // Rows
  context.font = `400 21px ${fontFamily}`;
  for (const item of cart.items) {
    y += rowHeight;
    context.textAlign = "left";
    context.fillStyle = foreground;
    const productName = truncateText(context, item.productName, 330);
    context.fillText(productName, productX, y);

    context.textAlign = "right";
    context.fillStyle = foreground;
    context.fillText(`${item.amount}`, amountX, y);
    context.fillText(formatCurrency(item.price), unitPriceX, y);
    context.font = `600 21px ${fontFamily}`;
    context.fillText(formatCurrency(item.amount * item.price), subtotalX, y);
    context.font = `400 21px ${fontFamily}`;

    y += 26;
    context.strokeStyle = border;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(padding, y);
    context.lineTo(width - padding, y);
    context.stroke();
  }

  // Total
  const totalY = y + 66;
  drawRoundedRect(context, padding, totalY - 34, width - padding * 2, 68, 16);
  context.fillStyle = border;
  context.globalAlpha = 0.35;
  context.fill();
  context.globalAlpha = 1;

  context.fillStyle = foreground;
  context.font = `700 26px ${fontFamily}`;
  context.textAlign = "left";
  context.fillText("TOTAL", padding + 24, totalY);

  context.fillStyle = success;
  context.font = `700 34px ${fontFamily}`;
  context.textAlign = "right";
  context.fillText(
    formatCurrency(cart.total),
    width - padding - 24,
    totalY,
  );

  // Footer
  context.fillStyle = muted;
  context.font = `400 18px ${fontFamily}`;
  context.textAlign = "center";
  context.fillText("Gracias por su compra", width / 2, totalY + 64);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("RECEIPT_BLOB_FAILED"));
    }, "image/png");
  });
};

const safeFileName = (value: string): string =>
  value
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "venta";

export type ReceiptDeliveryResult =
  | "whatsapp"
  | "shared"
  | "downloaded"
  | "cancelled";

export const normalizePhoneNumber = (value: string): string =>
  value.replace(/\D/g, "");

export const isValidPhoneNumber = (value: string): boolean => {
  const digits = normalizePhoneNumber(value);
  return digits.length >= 8 && digits.length <= 15;
};

const triggerDownload = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const deliverSaleReceipt = async (
  cart: CartDto,
  rawPhoneNumber?: string | null,
): Promise<ReceiptDeliveryResult> => {
  const blob = await generateSaleReceiptBlob(cart);
  const fileName = `venta-${safeFileName(cart.name ?? "sin-nombre")}.png`;
  const phoneNumber = normalizePhoneNumber(rawPhoneNumber ?? "");
  const file = new File([blob], fileName, { type: "image/png" });

  if (phoneNumber !== "") {
    triggerDownload(blob, fileName);

    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.write &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
      }
    } catch {
      // El portapapeles puede no estar disponible; la imagen ya se descargó.
    }

    // WhatsApp no permite adjuntar imágenes mediante wa.me (solo texto).
    // Abrimos el chat sin mensaje para que el usuario pegue la imagen copiada.
    const whatsappUrl = `https://wa.me/${phoneNumber}`;
    const link = document.createElement("a");
    link.href = whatsappUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();

    return "whatsapp";
  }

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `Venta ${cart.name ?? ""}`,
        text: `Total: ${formatCurrency(cart.total)}`,
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  triggerDownload(blob, fileName);

  return "downloaded";
};
