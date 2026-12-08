import { z } from "zod";
import { phoneSchema } from "./auth.validator.js";

export const createInquirySchema = z.object({
  body: z.object({
    property_id: z.coerce.number().int().positive().max(2_147_483_647),
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    phone: phoneSchema,
    message: z
      .string()
      .trim()
      .min(10, "Message must be at least 10 characters")
      .max(1000, "Message must be at most 1000 characters"),
    /** Honeypot: hidden in the UI, real users never fill it, bots usually do. */
    website: z.string().max(200).optional(),
  }),
});

export const inquiryListSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
});
