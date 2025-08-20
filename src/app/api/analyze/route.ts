import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { analyzeeFeedback, analyzeBatchFeedback } from '@/lib/ai';
import { calculateOpportunityScore } from '@/lib/scoring';
import { z } from 'zod';

const singleAnalysisSchema = z.object({
  feedbackId: z.string(),
});

const batchAnalysisSchema = z.object({
  feedbackIds: z.array(z.string()),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if it's a single analysis or batch analysis
    if (body.feedbackId) {
      return await handleSingleAnalysis(body);
    } else if (body.feedbackIds) {
      return await handleBatchAnalysis(body);
    } else {
      return NextResponse.json(
        { error: 'Either feedbackId or feedbackIds must be provided' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Analysis failed:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Analysis failed' },
      { status: 500 }
    );
  }
}

async function handleSingleAnalysis(body: any) {
  const { feedbackId } = singleAnalysisSchema.parse(body);
  
  // Get feedback from database
  const feedback = await prisma.feedback.findUnique({
    where: { id: feedbackId },
  });
  
  if (!feedback) {
    return NextResponse.json(
      { error: 'Feedback not found' },
      { status: 404 }
    );
  }
  
  // Analyze with AI
  const analysis = await analyzeeFeedback(feedback.content);
  
  // Map category display name to enum
  const categoryMapping: Record<string, string> = {
    'Win Enterprise Deals': 'WIN_ENTERPRISE_DEALS',
    'Ensure Regulatory & Data Compliance': 'ENSURE_REGULATORY_DATA_COMPLIANCE',
    'Improve Platform Usability & Performance': 'IMPROVE_PLATFORM_USABILITY_PERFORMANCE',
  };
  
  // Calculate new opportunity score with AI urgency
  const opportunityScore = calculateOpportunityScore(
    feedback.severity,
    feedback.region,
    analysis.urgencyScore
  );
  
  // Update feedback with AI results
  const updatedFeedback = await prisma.feedback.update({
    where: { id: feedbackId },
    data: {
      aiCategory: categoryMapping[analysis.category] as any,
      aiSummary: analysis.summary,
      aiSentiment: analysis.sentiment.toUpperCase() as any,
      aiUrgencyScore: analysis.urgencyScore,
      opportunityScore,
    },
  });
  
  return NextResponse.json({
    feedback: updatedFeedback,
    analysis,
  });
}

async function handleBatchAnalysis(body: any) {
  const { feedbackIds } = batchAnalysisSchema.parse(body);
  
  if (feedbackIds.length > 50) {
    return NextResponse.json(
      { error: 'Maximum 50 feedback items can be analyzed at once' },
      { status: 400 }
    );
  }
  
  // Get all feedback from database
  const feedbackList = await prisma.feedback.findMany({
    where: { id: { in: feedbackIds } },
    orderBy: { createdAt: 'desc' },
  });
  
  if (feedbackList.length === 0) {
    return NextResponse.json(
      { error: 'No feedback found' },
      { status: 404 }
    );
  }
  
  // Extract content for AI analysis
  const contentList = feedbackList.map(f => f.content);
  
  // Analyze all content with AI
  const analyses = await analyzeBatchFeedback(contentList);
  
  // Category mapping
  const categoryMapping: Record<string, string> = {
    'Win Enterprise Deals': 'WIN_ENTERPRISE_DEALS',
    'Ensure Regulatory & Data Compliance': 'ENSURE_REGULATORY_DATA_COMPLIANCE',
    'Improve Platform Usability & Performance': 'IMPROVE_PLATFORM_USABILITY_PERFORMANCE',
  };
  
  // Update all feedback with AI results
  const updatePromises = feedbackList.map(async (feedback, index) => {
    const analysis = analyses[index];
    
    const opportunityScore = calculateOpportunityScore(
      feedback.severity,
      feedback.region,
      analysis.urgencyScore
    );
    
    return prisma.feedback.update({
      where: { id: feedback.id },
      data: {
        aiCategory: categoryMapping[analysis.category] as any,
        aiSummary: analysis.summary,
        aiSentiment: analysis.sentiment.toUpperCase() as any,
        aiUrgencyScore: analysis.urgencyScore,
        opportunityScore,
      },
    });
  });
  
  const updatedFeedback = await Promise.all(updatePromises);
  
  return NextResponse.json({
    feedback: updatedFeedback,
    analyses,
    processed: updatedFeedback.length,
  });
}