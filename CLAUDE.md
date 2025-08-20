# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production with Turbopack
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Run ESLint with auto-fix
- `npm run typecheck` - Run TypeScript type checking
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

## Database Commands

- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema changes to database
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with test data

## Architecture

This is a Next.js 15 customer feedback aggregation and analysis platform that uses AI to categorize and analyze customer feedback.

### Core Technology Stack
- **Framework**: Next.js 15 with App Router and Turbopack
- **Database**: PostgreSQL with Prisma ORM
- **AI**: OpenAI GPT-4o-mini or Anthropic Claude Haiku for feedback analysis
- **UI**: Tailwind CSS with Radix UI components
- **State Management**: Zustand
- **Data Fetching**: TanStack Query

### Database Schema
The main `Feedback` model includes:
- Core fields: content, customerName, customerEmail, product, severity, region
- AI-generated fields: aiCategory (StrategicCategory), aiSummary, aiSentiment, aiUrgencyScore
- Computed field: opportunityScore

### Strategic Categories
Feedback is automatically categorized into three strategic business areas:
1. "Win Enterprise Deals" - Features affecting large enterprise customers
2. "Ensure Regulatory & Data Compliance" - Security, privacy, compliance issues  
3. "Improve Platform Usability & Performance" - UX/UI and performance issues

### Key Directories
- `src/app/api/` - API routes for feedback, analysis, stats, and file upload
- `src/app/(dashboard)/` - Dashboard pages (analytics, dashboard, settings)
- `src/components/` - Reusable React components organized by feature
- `src/lib/ai.ts` - AI analysis functions with OpenAI/Anthropic integration
- `src/lib/scoring.ts` - Opportunity scoring algorithm
- `src/lib/db.ts` - Prisma client configuration
- `prisma/` - Database schema and migrations

### AI Analysis Flow
The system supports both single and batch feedback analysis with rate limiting and error handling:
- **Single Analysis**: `analyzeeFeedback()` processes individual feedback using structured output with Zod schema validation
- **Batch Analysis**: `analyzeBatchFeedback()` processes in chunks of 5 with 1-second delays between batches to respect rate limits
- **Fallback Strategy**: Failed analyses receive placeholder results to maintain data consistency
- **Model Selection**: Automatically chooses OpenAI GPT-4o-mini or Anthropic Claude Haiku based on available API keys

### Opportunity Scoring Algorithm
Feedback receives a calculated opportunity score (1-10) based on:
- Severity level (CRITICAL=5, HIGH=4, MEDIUM=3, LOW=2)
- Region weight (US=3, EU=2, APAC=2, LATAM=1) 
- AI urgency score (1-10)
- Weighted calculation with severity=40%, urgency=40%, region=20%

### API Design Patterns
All API routes follow consistent patterns:
- Use Zod for request validation
- Return standardized error responses with HTTP status codes
- Handle database operations with Prisma transactions where needed
- Implement proper error boundaries and logging

### State Management Architecture
- **Zustand Store**: Global state for feedback data, filters, and UI state
- **TanStack Query**: Server state management with caching and background updates
- **Optimistic Updates**: UI updates immediately while syncing with server
- **Filter State**: Persisted in store for consistent filtering across components

### Environment Variables Required
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` - AI service API key (one required)