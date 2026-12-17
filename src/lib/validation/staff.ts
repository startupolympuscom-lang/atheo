import { z } from "zod";

export const createClientSchema = z.object({
  name: z.string().trim().min(2, "Client name is required").max(200),
  companyName: z.string().trim().max(200).optional().or(z.literal("")),
  email: z.string().trim().max(200).email("Enter a valid email").optional().or(z.literal("")),
  phone: z.string().trim().max(60).optional().or(z.literal("")),
  addressLine1: z.string().trim().max(200).optional().or(z.literal("")),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  postcode: z.string().trim().max(30).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(120),
  vatNumber: z.string().trim().max(60).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});
export type CreateClientInput = z.infer<typeof createClientSchema>;

export const createProductSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(200),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  unitPrice: z.number().min(0, "Price can't be negative").max(10_000_000),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const invoiceLineItemSchema = z.object({
  productId: z.string().uuid(),
  description: z.string().trim().min(1, "Description is required").max(500),
  quantity: z.number().min(0.01, "Quantity must be positive").max(1_000_000),
  unitPrice: z.number().min(0, "Unit price can't be negative").max(10_000_000),
});

export const INVOICE_STAMP_VARIANTS = ["stamp_1", "stamp_2", "none"] as const;
export type InvoiceStampVariant = (typeof INVOICE_STAMP_VARIANTS)[number];

export const createInvoiceSchema = z.object({
  clientId: z.string().uuid("Choose a client"),
  items: z.array(invoiceLineItemSchema).min(1, "Add at least one line item"),
  dueDate: z.string().trim().optional().or(z.literal("")),
  taxRate: z.number().min(0, "Tax rate can't be negative").max(100, "Tax rate can't exceed 100%"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  stampVariant: z.enum(INVOICE_STAMP_VARIANTS),
});
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
