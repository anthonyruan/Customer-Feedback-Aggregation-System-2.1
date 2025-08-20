import { SEVERITY_LEVELS, REGIONS, OPPORTUNITY_SCORE_WEIGHTS } from './constants';
import type { Severity, Region } from '../types';

export function calculateOpportunityScore(
  severity: Severity,
  region: Region,
  aiUrgencyScore: number = 5
): number {
  // Get severity score (2-5)
  const severityScore = SEVERITY_LEVELS[severity].score;
  
  // Get region weight (1-3)
  const regionWeight = REGIONS[region].weight;
  
  // Normalize scores to 0-1 range
  const normalizedSeverity = (severityScore - 2) / 3; // (2-5) -> (0-1)
  const normalizedRegion = (regionWeight - 1) / 2; // (1-3) -> (0-1)
  const normalizedUrgency = (aiUrgencyScore - 1) / 9; // (1-10) -> (0-1)
  
  // Calculate weighted average
  const weightedScore = 
    normalizedSeverity * OPPORTUNITY_SCORE_WEIGHTS.severity +
    normalizedRegion * OPPORTUNITY_SCORE_WEIGHTS.region +
    normalizedUrgency * OPPORTUNITY_SCORE_WEIGHTS.urgency;
  
  // Convert back to 1-10 scale and round to 1 decimal
  const finalScore = 1 + weightedScore * 9;
  return Math.round(finalScore * 10) / 10;
}

export function getScoreColor(score: number): string {
  if (score >= 8) return 'text-red-600';
  if (score >= 6) return 'text-orange-600';
  if (score >= 4) return 'text-yellow-600';
  return 'text-green-600';
}

export function getScoreLabel(score: number): string {
  if (score >= 8) return 'Critical';
  if (score >= 6) return 'High';
  if (score >= 4) return 'Medium';
  return 'Low';
}