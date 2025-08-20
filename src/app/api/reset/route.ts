import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    // Add a safety check - only allow in development
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Reset is not allowed in production' },
        { status: 403 }
      );
    }

    // Delete all feedback records
    const deleteResult = await prisma.feedback.deleteMany();

    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${deleteResult.count} feedback records`,
      deletedCount: deleteResult.count
    });
  } catch (error) {
    console.error('Failed to reset data:', error);
    return NextResponse.json(
      { error: 'Failed to reset data' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to reset data.' },
    { status: 405 }
  );
}