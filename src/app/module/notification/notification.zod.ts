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

export const deviceTokenBodySchema = z.object({
  token: z
    .string()
    .trim()
    .min(1, "Device token is required")
    .max(4096, "Device token is too long")
    .regex(/^\S+$/, "Device token must not contain whitespace"),
});

export type DeviceTokenInput = z.output<typeof deviceTokenBodySchema>;
