import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';
import type { DashboardStats } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');
    
    // Build filter conditions from query params (same as feedback API)
    const where: Prisma.FeedbackWhereInput = {};
    
    if (searchParams.get('severities')) {
      where.severity = { in: searchParams.get('severities')?.split(',') as any };
    }
    if (searchParams.get('regions')) {
      where.region = { in: searchParams.get('regions')?.split(',') as any };
    }
    if (searchParams.get('products')) {
      where.product = { in: searchParams.get('products')?.split(',') };
    }
    
    // Get basic counts
    const [
      totalFeedback,
      criticalIssues,
      complianceIssues,
      averageScoreResult,
    ] = await Promise.all([
      prisma.feedback.count({ where }),
      prisma.feedback.count({
        where: { ...where, severity: 'CRITICAL' },
      }),
      prisma.feedback.count({
        where: { ...where, aiCategory: 'ENSURE_REGULATORY_DATA_COMPLIANCE' },
      }),
      prisma.feedback.aggregate({
        where: { ...where, opportunityScore: { not: null } },
        _avg: { opportunityScore: true },
      }),
    ]);
    
    // Get distribution data
    const [categoryDist, severityDist, regionDist, sentimentDist] = await Promise.all([
      prisma.feedback.groupBy({
        by: ['aiCategory'],
        where: { ...where, aiCategory: { not: null } },
        _count: true,
      }),
      prisma.feedback.groupBy({
        by: ['severity'],
        where,
        _count: true,
      }),
      prisma.feedback.groupBy({
        by: ['region'],
        where,
        _count: true,
      }),
      prisma.feedback.groupBy({
        by: ['aiSentiment'],
        where: { ...where, aiSentiment: { not: null } },
        _count: true,
      }),
    ]);
    
    // Get trend data for the last N days
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    
    const trendData = [];
    for (let i = 0; i < days; i++) {
      const date = subDays(endDate, i);
      const dayStart = startOfDay(date);
      const dayEnd = endOfDay(date);
      
      const [dayCount, dayAvgScore] = await Promise.all([
        prisma.feedback.count({
          where: {
            ...where,
            createdAt: {
              gte: dayStart,
              lte: dayEnd,
            },
          },
        }),
        prisma.feedback.aggregate({
          where: {
            ...where,
            createdAt: {
              gte: dayStart,
              lte: dayEnd,
            },
            opportunityScore: { not: null },
          },
          _avg: { opportunityScore: true },
        }),
      ]);
      
      trendData.unshift({
        date: format(date, 'yyyy-MM-dd'),
        count: dayCount,
        averageScore: dayAvgScore._avg.opportunityScore || 0,
      });
    }
    
    // Map enum values to display names
    const categoryMapping: Record<string, string> = {
      'WIN_ENTERPRISE_DEALS': 'Win Enterprise Deals',
      'ENSURE_REGULATORY_DATA_COMPLIANCE': 'Ensure Regulatory & Data Compliance',
      'IMPROVE_PLATFORM_USABILITY_PERFORMANCE': 'Improve Platform Usability & Performance',
    };
    
    const stats: DashboardStats = {
      totalFeedback,
      criticalIssues,
      complianceIssues,
      averageOpportunityScore: Math.round((averageScoreResult._avg.opportunityScore || 0) * 10) / 10,
      categoryDistribution: categoryDist.reduce((acc, item) => {
        if (item.aiCategory) {
          const displayName = categoryMapping[item.aiCategory] as any;
          acc[displayName] = item._count;
        }
        return acc;
      }, {} as Record<string, number>),
      severityDistribution: severityDist.reduce((acc, item) => {
        acc[item.severity] = item._count;
        return acc;
      }, {} as Record<string, number>),
      regionDistribution: regionDist.reduce((acc, item) => {
        acc[item.region] = item._count;
        return acc;
      }, {} as Record<string, number>),
      sentimentDistribution: sentimentDist.reduce((acc, item) => {
        if (item.aiSentiment) {
          acc[item.aiSentiment.toLowerCase() as any] = item._count;
        }
        return acc;
      }, {} as Record<string, number>),
      trendData,
    };
    
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}