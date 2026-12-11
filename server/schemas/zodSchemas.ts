import { z } from "zod";

// Shared custom validators
export const coordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90, { message: "Latitude must be between -90 and 90" }),
  longitude: z.number().min(-180).max(180, { message: "Longitude must be between -180 and 180" }),
});

export const severitySchema = z.enum(["Critical", "High", "Medium", "Low"]);

// User schemas
export const userRegisterSchema = z.object({
  email: z.string().email({ message: "Invalid email structure" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  name: z.string().min(2, { message: "Name must be at least 2 characters" }).optional(),
  phone: z.string().optional(),
  role: z.enum(["admin", "govt_analyst", "contributor", "beneficiary", "community_reporter"]).default("contributor")
});

export const userLoginSchema = z.object({
  email: z.string().email({ message: "Invalid email" }),
  password: z.string().min(6, { message: "Password is too short" })
});

// Report schemas
export const reportCreateSchema = z.object({
  location: z.string().min(2, { message: "Location description is required" }),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  incidentType: z.string().min(1, { message: "Incident category is required" }),
  severity: severitySchema,
  description: z.string().min(10, { message: "Provide a description of at least 10 characters" }),
  evidence: z.array(z.string().url({ message: "Evidence attachments must be valid URLs" })).optional()
});

export const reportUpdateSchema = reportCreateSchema.partial();

// Alert schemas
export const alertCreateSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  severity: severitySchema,
  targetArea: z.string().min(2),
  score: z.number().min(0).max(100).optional()
});

export const alertUpdateSchema = z.object({
  severity: severitySchema.optional(),
  description: z.string().min(10).optional(),
  status: z.enum(["active", "acknowledged", "resolved"])
});

// Notifications
export const notificationSendSchema = z.object({
  title: z.string().min(3),
  message: z.string().min(5),
  type: z.enum(["critical_warning", "system_alert", "info"]),
  targetUsers: z.array(z.string()).optional() // specific user UIDs or empty for broadcast
});
