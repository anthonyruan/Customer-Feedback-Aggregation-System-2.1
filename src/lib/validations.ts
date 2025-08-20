import { z } from "zod";
import { STRATEGIC_CATEGORIES, SENTIMENT_TYPES } from "./constants";

export const severitySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
export const regionSchema = z.enum(["US", "EU", "APAC", "LATAM"]);
export const strategicCategorySchema = z.enum(STRATEGIC_CATEGORIES);
export const sentimentSchema = z.enum(SENTIMENT_TYPES);

export const feedbackSchema = z.object({
  content: z.string().min(1, "Content is required"),
  customerName: z.string().optional(),
  customerEmail: z.string().email().optional().or(z.literal("")),
  product: z.string().optional(),
  severity: severitySchema,
  region: regionSchema,
});

export const feedbackWithAISchema = feedbackSchema.extend({
  id: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
  aiCategory: strategicCategorySchema.optional(),
  aiSummary: z.string().optional(),
  aiSentiment: sentimentSchema.optional(),
  aiUrgencyScore: z.number().min(1).max(10).optional(),
  opportunityScore: z.number().min(1).max(10).optional(),
});

export const filtersSchema = z.object({
  categories: z.array(strategicCategorySchema).optional(),
  products: z.array(z.string()).optional(),
  severities: z.array(severitySchema).optional(),
  regions: z.array(regionSchema).optional(),
  sentiments: z.array(sentimentSchema).optional(),
  dateRange: z.object({
    from: z.date(),
    to: z.date(),
  }).optional(),
});

export const aiAnalysisResultSchema = z.object({
  category: strategicCategorySchema,
  summary: z.string(),
  sentiment: sentimentSchema,
  urgencyScore: z.number().min(1).max(10),
  confidence: z.number().min(0).max(1),
});

export const csvRowSchema = z.object({
  content: z.string().min(1),
  customerName: z.string().optional(),
  customerEmail: z.string().email().optional().or(z.literal("")),
  product: z.string().optional(),
  severity: severitySchema,
  region: regionSchema,
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type FeedbackWithAI = z.infer<typeof feedbackWithAISchema>;
export type FiltersInput = z.infer<typeof filtersSchema>;
export type AIAnalysisResult = z.infer<typeof aiAnalysisResultSchema>;
export type CSVRow = z.infer<typeof csvRowSchema>;