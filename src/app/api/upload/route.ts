import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseCSVContent } from '@/lib/csv';
import { calculateOpportunityScore } from '@/lib/scoring';
import type { UploadResult } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }
    
    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'File must be a CSV file' },
        { status: 400 }
      );
    }
    
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      return NextResponse.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      );
    }
    
    // Read file content
    const csvContent = await file.text();
    
    // Parse CSV
    let parsedRows;
    try {
      parsedRows = await parseCSVContent(csvContent);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to parse CSV' },
        { status: 400 }
      );
    }
    
    if (parsedRows.length === 0) {
      return NextResponse.json(
        { error: 'No valid data rows found in CSV' },
        { status: 400 }
      );
    }
    
    // Process rows in batches
    const batchSize = 100;
    const results: UploadResult = {
      success: true,
      processed: 0,
      failed: 0,
      errors: [],
    };
    
    for (let i = 0; i < parsedRows.length; i += batchSize) {
      const batch = parsedRows.slice(i, i + batchSize);
      
      const createPromises = batch.map(async (row) => {
        try {
          // Calculate opportunity score
          const opportunityScore = calculateOpportunityScore(
            row.severity,
            row.region,
            5 // Default urgency score, will be updated after AI analysis
          );
          
          const feedback = await prisma.feedback.create({
            data: {
              content: row.content,
              customerName: row.customerName || null,
              customerEmail: row.customerEmail || null,
              product: row.product || null,
              severity: row.severity,
              region: row.region,
              opportunityScore,
            },
          });
          
          results.processed++;
          return feedback;
        } catch (error) {
          results.failed++;
          results.errors?.push(
            `Row ${i + batch.indexOf(row) + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
          return null;
        }
      });
      
      await Promise.all(createPromises);
    }
    
    // If more than 50% failed, consider it a failure
    if (results.failed > results.processed) {
      results.success = false;
    }
    
    return NextResponse.json(results);
  } catch (error) {
    console.error('Upload failed:', error);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Return CSV template
  const headers = ['content', 'customerName', 'customerEmail', 'product', 'severity', 'region'];
  const sampleData = [
    [
      'The platform is too slow for our enterprise needs',
      'John Smith',
      'john.smith@enterprise.com',
      'Core Platform',
      'CRITICAL',
      'US'
    ],
    [
      'We need GDPR compliance features',
      'Maria Garcia',
      'maria@eurocorp.eu',
      'Security Module',
      'HIGH',
      'EU'
    ],
    [
      'Love the new analytics features!',
      'Carlos Rodriguez',
      'carlos@startup.mx',
      'Analytics',
      'LOW',
      'LATAM'
    ]
  ];
  
  const csvContent = [
    headers.join(','),
    ...sampleData.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
  
  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="feedback_template.csv"',
    },
  });
}