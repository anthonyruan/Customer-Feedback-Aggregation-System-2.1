import { STRATEGIC_CATEGORIES, SEVERITY_LEVELS, REGIONS, SENTIMENT_TYPES } from "@/lib/constants";

export type StrategicCategory = typeof STRATEGIC_CATEGORIES[number];
export type Severity = keyof typeof SEVERITY_LEVELS;
export type Region = keyof typeof REGIONS;
export type Sentiment = typeof SENTIMENT_TYPES[number];

export interface Feedback {
  id: string;
  content: string;
  customerName?: string | null;
  customerEmail?: string | null;
  product?: string | null;
  severity: Severity;
  region: Region;
  createdAt: Date | string;
  updatedAt: Date | string;
  
  // AI-generated fields  
  aiCategory?: string | null;
  aiSummary?: string | null;
  aiSentiment?: string | null;
  aiUrgencyScore?: number | null; // 1-10
  
  // Computed field
  opportunityScore?: number | null; // 1-10
}

export interface FeedbackFilters {
  categories?: StrategicCategory[];
  products?: string[];
  severities?: Severity[];
  regions?: Region[];
  sentiments?: Sentiment[];
  dateRange?: {
    from: Date;
    to: Date;
  };
}

export interface DashboardStats {
  totalFeedback: number;
  criticalIssues: number;
  complianceIssues: number;
  averageOpportunityScore: number;
  categoryDistribution: Record<StrategicCategory, number>;
  severityDistribution: Record<Severity, number>;
  regionDistribution: Record<Region, number>;
  sentimentDistribution: Record<Sentiment, number>;
  trendData: Array<{
    date: string;
    count: number;
    averageScore: number;
  }>;
}

export interface AIAnalysisResult {
  category: StrategicCategory;
  summary: string;
  sentiment: Sentiment;
  urgencyScore: number;
  confidence: number;
}

export interface UploadResult {
  success: boolean;
  processed: number;
  failed: number;
  errors?: string[];
}