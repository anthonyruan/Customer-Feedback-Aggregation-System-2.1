import { PrismaClient, Severity, Region, StrategicCategory, Sentiment } from '@prisma/client'

const prisma = new PrismaClient()

const sampleFeedback = [
  {
    content: "The platform is too slow for our enterprise needs. Page load times are unacceptable for our team of 500+ users.",
    customerName: "John Smith",
    customerEmail: "john.smith@enterprise.com",
    product: "Core Platform",
    severity: Severity.CRITICAL,
    region: Region.US,
    aiCategory: StrategicCategory.WIN_ENTERPRISE_DEALS,
    aiSummary: "Critical performance issues affecting large enterprise user base",
    aiSentiment: Sentiment.NEGATIVE,
    aiUrgencyScore: 9,
    opportunityScore: 8.7,
  },
  {
    content: "We need GDPR compliance features for our European operations. This is blocking our deployment.",
    customerName: "Maria Garcia",
    customerEmail: "maria@eurocorp.eu",
    product: "Security Module",
    severity: Severity.HIGH,
    region: Region.EU,
    aiCategory: StrategicCategory.ENSURE_REGULATORY_DATA_COMPLIANCE,
    aiSummary: "GDPR compliance requirements blocking European deployment",
    aiSentiment: Sentiment.NEUTRAL,
    aiUrgencyScore: 8,
    opportunityScore: 7.2,
  },
  {
    content: "The user interface is confusing. Our team spends too much time trying to figure out basic features.",
    customerName: "Sarah Kim",
    customerEmail: "sarah.kim@techstartup.com",
    product: "Dashboard",
    severity: Severity.MEDIUM,
    region: Region.APAC,
    aiCategory: StrategicCategory.IMPROVE_PLATFORM_USABILITY_PERFORMANCE,
    aiSummary: "UI/UX issues causing productivity loss for users",
    aiSentiment: Sentiment.NEGATIVE,
    aiUrgencyScore: 6,
    opportunityScore: 5.1,
  },
  {
    content: "Love the new analytics features! They've really helped us understand our data better.",
    customerName: "Carlos Rodriguez",
    customerEmail: "carlos@startup.mx",
    product: "Analytics",
    severity: Severity.LOW,
    region: Region.LATAM,
    aiCategory: StrategicCategory.IMPROVE_PLATFORM_USABILITY_PERFORMANCE,
    aiSummary: "Positive feedback on analytics features improving data insights",
    aiSentiment: Sentiment.POSITIVE,
    aiUrgencyScore: 3,
    opportunityScore: 2.8,
  },
  {
    content: "We need better API documentation and more comprehensive SDK support for our integration.",
    customerName: "Alex Chen",
    customerEmail: "alex@devtools.com",
    product: "API",
    severity: Severity.MEDIUM,
    region: Region.US,
    aiCategory: StrategicCategory.WIN_ENTERPRISE_DEALS,
    aiSummary: "Developer experience improvements needed for API integration",
    aiSentiment: Sentiment.NEUTRAL,
    aiUrgencyScore: 5,
    opportunityScore: 6.2,
  },
]

async function main() {
  console.log('🌱 Start seeding...')
  
  // Clear existing data
  await prisma.feedback.deleteMany()
  
  // Create sample feedback
  for (const feedback of sampleFeedback) {
    await prisma.feedback.create({
      data: feedback,
    })
  }
  
  console.log('✅ Seeding finished.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })