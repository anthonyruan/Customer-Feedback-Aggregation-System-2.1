export const STRATEGIC_CATEGORIES = [
  "Win Enterprise Deals",
  "Ensure Regulatory & Data Compliance",
  "Improve Platform Usability & Performance",
] as const;

export const SEVERITY_LEVELS = {
  CRITICAL: { value: "CRITICAL", score: 5, label: "Critical" },
  HIGH: { value: "HIGH", score: 4, label: "High" },
  MEDIUM: { value: "MEDIUM", score: 3, label: "Medium" },
  LOW: { value: "LOW", score: 2, label: "Low" },
} as const;

export const REGIONS = {
  US: { value: "US", weight: 3, label: "United States" },
  EU: { value: "EU", weight: 2, label: "Europe" },
  APAC: { value: "APAC", weight: 1, label: "Asia-Pacific" },
  LATAM: { value: "LATAM", weight: 1, label: "Latin America" },
} as const;

export const SENTIMENT_TYPES = ["positive", "neutral", "negative"] as const;

export const OPPORTUNITY_SCORE_WEIGHTS = {
  severity: 0.4,
  region: 0.3,
  urgency: 0.3,
} as const;