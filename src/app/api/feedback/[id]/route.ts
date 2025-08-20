import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { feedbackSchema } from '@/lib/validations';
import { calculateOpportunityScore } from '@/lib/scoring';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const feedback = await prisma.feedback.findUnique({
      where: { id: params.id },
    });
    
    if (!feedback) {
      return NextResponse.json(
        { error: 'Feedback not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(feedback);
  } catch (error) {
    console.error('Failed to fetch feedback:', error);
    return NextResponse.json(
      { error: 'Failed to fetch feedback' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const validatedData = feedbackSchema.parse(body);
    
    // Check if feedback exists
    const existingFeedback = await prisma.feedback.findUnique({
      where: { id: params.id },
    });
    
    if (!existingFeedback) {
      return NextResponse.json(
        { error: 'Feedback not found' },
        { status: 404 }
      );
    }
    
    // Recalculate opportunity score
    const opportunityScore = calculateOpportunityScore(
      validatedData.severity,
      validatedData.region,
      existingFeedback.aiUrgencyScore || 5
    );
    
    const feedback = await prisma.feedback.update({
      where: { id: params.id },
      data: {
        ...validatedData,
        opportunityScore,
      },
    });
    
    return NextResponse.json(feedback);
  } catch (error) {
    console.error('Failed to update feedback:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update feedback' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const feedback = await prisma.feedback.findUnique({
      where: { id: params.id },
    });
    
    if (!feedback) {
      return NextResponse.json(
        { error: 'Feedback not found' },
        { status: 404 }
      );
    }
    
    await prisma.feedback.delete({
      where: { id: params.id },
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete feedback:', error);
    return NextResponse.json(
      { error: 'Failed to delete feedback' },
      { status: 500 }
    );
  }
}