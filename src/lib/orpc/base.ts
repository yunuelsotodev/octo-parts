import { oc } from "@orpc/contract";
import { z } from "zod";

export const base = oc.errors({
  UNAUTHORIZED: { status: 401, message: "No autenticado" },
  FORBIDDEN: { status: 403, message: "No autorizado" },
  NOT_FOUND: {
    status: 404,
    message: "No encontrado",
    data: z.object({ resource: z.string(), id: z.string() }),
  },
  VALIDATION: {
    status: 422,
    message: "Datos invalidos",
    data: z.object({ detail: z.string() }),
  },
  UPLOAD_FAILED: { status: 502, message: "Error al subir imagenes" },
  INTERNAL: { status: 500, message: "Error interno" },
});
