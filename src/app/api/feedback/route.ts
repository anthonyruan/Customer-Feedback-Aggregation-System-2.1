import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { feedbackSchema, filtersSchema } from '@/lib/validations';
import { calculateOpportunityScore } from '@/lib/scoring';
import { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse filters from query parameters
    const filters: any = {};
    
    if (searchParams.get('categories')) {
      filters.categories = searchParams.get('categories')?.split(',');
    }
    if (searchParams.get('products')) {
      filters.products = searchParams.get('products')?.split(',');
    }
    if (searchParams.get('severities')) {
      filters.severities = searchParams.get('severities')?.split(',');
    }
    if (searchParams.get('regions')) {
      filters.regions = searchParams.get('regions')?.split(',');
    }
    if (searchParams.get('sentiments')) {
      filters.sentiments = searchParams.get('sentiments')?.split(',');
    }
    
    // Build Prisma where clause
    const where: Prisma.FeedbackWhereInput = {};
    
    if (filters.severities?.length) {
      where.severity = { in: filters.severities };
    }
    if (filters.regions?.length) {
      where.region = { in: filters.regions };
    }
    if (filters.products?.length) {
      where.product = { in: filters.products };
    }
    if (filters.categories?.length) {
      // Map display names to enum values
      const categoryMapping: Record<string, string> = {
        'Win Enterprise Deals': 'WIN_ENTERPRISE_DEALS',
        'Ensure Regulatory & Data Compliance': 'ENSURE_REGULATORY_DATA_COMPLIANCE',
        'Improve Platform Usability & Performance': 'IMPROVE_PLATFORM_USABILITY_PERFORMANCE',
      };
      const mappedCategories = filters.categories.map((cat: string) => categoryMapping[cat]).filter(Boolean);
      if (mappedCategories.length) {
        where.aiCategory = { in: mappedCategories };
      }
    }
    if (filters.sentiments?.length) {
      where.aiSentiment = { in: filters.sentiments.map((s: string) => s.toUpperCase()) };
    }
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;
    
    // Sorting
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    
    const orderBy: Prisma.FeedbackOrderByWithRelationInput = {};
    orderBy[sortBy as keyof Prisma.FeedbackOrderByWithRelationInput] = sortOrder as 'asc' | 'desc';
    
    const [feedback, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.feedback.count({ where }),
    ]);
    
    return NextResponse.json({
      feedback,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Failed to fetch feedback:', error);
    return NextResponse.json(
      { error: 'Failed to fetch feedback' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = feedbackSchema.parse(body);
    
    // Calculate opportunity score
    const opportunityScore = calculateOpportunityScore(
      validatedData.severity,
      validatedData.region,
      5 // Default urgency score, will be updated after AI analysis
    );
    
    const feedback = await prisma.feedback.create({
      data: {
        ...validatedData,
        opportunityScore,
      },
    });
    
    return NextResponse.json(feedback, { status: 201 });
  } catch (error) {
    console.error('Failed to create feedback:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create feedback' },
      { status: 500 }
    );
  }
}