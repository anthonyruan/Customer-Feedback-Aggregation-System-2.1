import { openai } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';
import { generateObject } from 'ai';
import { z } from 'zod';
import { STRATEGIC_CATEGORIES, SENTIMENT_TYPES } from './constants';
import type { AIAnalysisResult } from '../types';

const aiAnalysisSchema = z.object({
  category: z.enum(STRATEGIC_CATEGORIES),
  summary: z.string().max(200),
  sentiment: z.enum(SENTIMENT_TYPES),
  urgencyScore: z.number().min(1).max(10),
  confidence: z.number().min(0).max(1),
});

const getAIModel = () => {
  if (process.env.OPENAI_API_KEY) {
    return openai('gpt-4o-mini');
  } else if (process.env.ANTHROPIC_API_KEY) {
    return anthropic('claude-3-haiku-20240307');
  } else {
    throw new Error('No AI API key configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY');
  }
};

export async function analyzeeFeedback(content: string): Promise<AIAnalysisResult> {
  try {
    const model = getAIModel();
    
    const { object } = await generateObject({
      model,
      schema: aiAnalysisSchema,
      prompt: `
        Analyze this customer feedback and categorize it into one of these strategic categories:
        1. "Win Enterprise Deals" - Features/issues that affect large enterprise customers
        2. "Ensure Regulatory & Data Compliance" - Security, privacy, compliance-related issues
        3. "Improve Platform Usability & Performance" - UX/UI issues, performance problems, general usability
        
        Also provide:
        - A one-sentence summary (max 200 chars)
        - Sentiment analysis (positive, neutral, negative)
        - Urgency score (1-10, where 10 is most urgent)
        - Confidence level (0-1) in your analysis
        
        Customer feedback: "${content}"
      `,
    });

    return object;
  } catch (error) {
    console.error('AI analysis failed:', error);
    throw new Error('Failed to analyze feedback with AI');
  }
}

export async function analyzeBatchFeedback(feedbackList: string[]): Promise<AIAnalysisResult[]> {
  const results: AIAnalysisResult[] = [];
  
  // Process in batches of 5 to avoid rate limits
  const batchSize = 5;
  for (let i = 0; i < feedbackList.length; i += batchSize) {
    const batch = feedbackList.slice(i, i + batchSize);
    const batchPromises = batch.map(content => analyzeeFeedback(content));
    
    try {
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    } catch (error) {
      console.error(`Batch ${i / batchSize + 1} failed:`, error);
      // Add placeholder results for failed batch
      const placeholderResults = batch.map(() => ({
        category: "Improve Platform Usability & Performance" as const,
        summary: "Analysis failed - please retry",
        sentiment: "neutral" as const,
        urgencyScore: 5,
        confidence: 0,
      }));
      results.push(...placeholderResults);
    }
    
    // Add delay between batches to respect rate limits
    if (i + batchSize < feedbackList.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
}