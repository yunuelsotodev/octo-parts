import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import { activityLogs } from "@/infrastructure/persistence/drizzle/schema";
import type { ActivityLogInput } from "../domain/user-admin.type";

export const logActivity = async (data: ActivityLogInput): Promise<void> => {
  try {
    await db.insert(activityLogs).values({
      userId: data.userId ?? null,
      actorName: data.actorName?.trim() || null,
      actorEmail: data.actorEmail?.trim() || null,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId ?? null,
      description: data.description,
      metadata: data.metadata ?? null,
    });
  } catch (error) {
    console.error("No se pudo registrar la actividad", error);
  }
};

export const logSessionActivity = async (
  headers: Headers,
  data: Omit<ActivityLogInput, "userId" | "actorName" | "actorEmail">,
): Promise<void> => {
  try {
    const session = await auth.api.getSession({ headers });
    if (!session) return;

    await logActivity({
      ...data,
      userId: session.user.id,
      actorName: session.user.name,
      actorEmail: session.user.email,
    });
  } catch (error) {
    console.error("No se pudo registrar la actividad de sesión", error);
  }
};
