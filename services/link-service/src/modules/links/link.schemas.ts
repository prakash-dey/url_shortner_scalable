import { z } from "zod";

const destinationUrlSchema = z
  .string()
  .trim()
  .min(1, "Destination URL is required")
  .max(4096, "Destination URL is too long")
  .url("Destination URL must be valid")
  .refine(value => {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  }, "Only HTTP and HTTPS URLs are allowed");

const customAliasSchema = z
  .string()
  .trim()
  .min(3, "Custom alias must contain at least 3 characters")
  .max(20, "Custom alias cannot exceed 20 characters")
  .regex(
    /^[a-zA-Z0-9-]+$/,
    "Custom alias may contain only letters, numbers and hyphens"
  )
  .transform(value => value.toLowerCase());

export const createLinkBodySchema = z
  .object({
    destinationUrl: destinationUrlSchema,

    customAlias: customAliasSchema.optional(),

    redirectType: z
      .union([z.literal(301), z.literal(302)])
      .default(302),

    expiresAt: z
      .string()
      .datetime({ offset: true })
      .optional()
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.expiresAt !== undefined &&
      new Date(value.expiresAt).getTime() <= Date.now()
    ) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Expiration date must be in the future"
      });
    }
  });

export type CreateLinkBody = z.infer<typeof createLinkBodySchema>;