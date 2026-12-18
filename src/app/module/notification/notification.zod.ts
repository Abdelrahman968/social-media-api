import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid notification ID format");

export const notificationIdParamSchema = z.object({
  notificationId: objectIdSchema,
});

export const notificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type NotificationsQuery = z.output<typeof notificationsQuerySchema>;
