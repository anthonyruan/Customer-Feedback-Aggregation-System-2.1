import { csvRowSchema, type CSVRow } from './validations';
import type { UploadResult } from '../types';

export function parseCSVContent(csvContent: string): Promise<CSVRow[]> {
  return new Promise((resolve, reject) => {
    const rows: CSVRow[] = [];
    const errors: string[] = [];
    const lines = csvContent.split('\n');
    
    if (lines.length < 2) {
      reject(new Error('CSV must have at least a header row and one data row'));
      return;
    }
    
    // Parse header
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const expectedHeaders = ['content', 'customerName', 'customerEmail', 'product', 'severity', 'region'];
    
    // Validate headers
    if (!headers.includes('content') || !headers.includes('severity') || !headers.includes('region')) {
      reject(new Error('CSV must include at least: content, severity, region columns'));
      return;
    }
    
    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue; // Skip empty lines
      
      const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
      const row: Record<string, any> = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      try {
        const validatedRow = csvRowSchema.parse(row);
        rows.push(validatedRow);
      } catch (error) {
        errors.push(`Row ${i + 1}: ${error instanceof Error ? error.message : 'Invalid data'}`);
      }
    }
    
    if (errors.length > 0 && rows.length === 0) {
      reject(new Error(`All rows failed validation:\n${errors.join('\n')}`));
    } else {
      resolve(rows);
    }
  });
}

export function validateCSVFile(file: File): Promise<boolean> {
  return new Promise((resolve, reject) => {
    if (!file.name.endsWith('.csv')) {
      reject(new Error('File must be a CSV file'));
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      reject(new Error('File size must be less than 10MB'));
      return;
    }
    
    resolve(true);
  });
}

export function downloadCSVTemplate(): void {
  const headers = ['content', 'customerName', 'customerEmail', 'product', 'severity', 'region'];
  const sampleData = [
    [
      'The platform is too slow for our needs',
      'John Doe',
      'john@example.com',
      'Core Platform',
      'HIGH',
      'US'
    ],
    [
      'Love the new features!',
      'Jane Smith',
      'jane@example.com',
      'Dashboard',
      'LOW',
      'EU'
    ]
  ];
  
  const csvContent = [
    headers.join(','),
    ...sampleData.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'feedback_template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}