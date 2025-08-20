'use client'

import { useState, useEffect } from 'react'
import { Feedback, DashboardStats, FeedbackFilters as FilterType } from '@/types'
import FileUpload from '@/components/upload/FileUpload'
import FeedbackCharts from '@/components/charts/FeedbackCharts'
import FeedbackFilters from '@/components/filters/FeedbackFilters'
import BatchAnalysis from '@/components/analysis/BatchAnalysis'
import { ResetButton } from '@/components/settings/ResetButton'
import { Download } from 'lucide-react'

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [showAnalysis, setShowAnalysis] = useState(false)
  const [selectedFeedback, setSelectedFeedback] = useState<string[]>([])
  const [filters, setFilters] = useState<FilterType>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [products, setProducts] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalFeedback, setTotalFeedback] = useState(0)
  const itemsPerPage = 20

  const fetchData = async (newFilters?: FilterType, search?: string, page: number = 1) => {
    try {
      setLoading(true)
      
      // Build query parameters
      const params = new URLSearchParams()
      
      if (newFilters?.categories?.length) {
        params.set('categories', newFilters.categories.join(','))
      }
      if (newFilters?.severities?.length) {
        params.set('severities', newFilters.severities.join(','))
      }
      if (newFilters?.regions?.length) {
        params.set('regions', newFilters.regions.join(','))
      }
      if (newFilters?.products?.length) {
        params.set('products', newFilters.products.join(','))
      }
      if (newFilters?.sentiments?.length) {
        params.set('sentiments', newFilters.sentiments.join(','))
      }
      if (search) {
        params.set('search', search)
      }
      params.set('page', page.toString())
      params.set('limit', itemsPerPage.toString())
      
      // Fetch stats and feedback in parallel
      const [statsRes, feedbackRes] = await Promise.all([
        fetch(`/api/stats?${params.toString()}`),
        fetch(`/api/feedback?${params.toString()}`)
      ])

      if (!statsRes.ok || !feedbackRes.ok) {
        throw new Error('Failed to fetch data')
      }

      const [statsData, feedbackData] = await Promise.all([
        statsRes.json(),
        feedbackRes.json()
      ])

      setStats(statsData)
      setFeedback(feedbackData.feedback || [])
      setTotalFeedback(feedbackData.pagination?.total || 0)
      setTotalPages(feedbackData.pagination?.pages || 1)
      setCurrentPage(page)
      
      // Extract unique products for filter
      const uniqueProducts = [...new Set(feedbackData.feedback?.map((f: Feedback) => f.product).filter(Boolean))]
      setProducts(uniqueProducts)
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData(filters, searchQuery, 1)
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8 max-w-md">
          <div className="text-red-600 text-xl font-semibold mb-4">Error</div>
          <p className="text-gray-700 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const downloadCurrentData = () => {
    if (feedback.length === 0) {
      alert('No feedback data available to download')
      return
    }

    // Filter only analyzed feedback (has AI data)
    const analyzedFeedback = feedback.filter(f => f.aiCategory && f.aiSummary)
    
    if (analyzedFeedback.length === 0) {
      alert('No analyzed feedback available to download. Please run AI analysis first.')
      return
    }

    // Create CSV content
    const csvHeaders = [
      'Feedback ID',
      'Date',
      'Customer Name',
      'Customer Email',
      'Product',
      'Content',
      'Severity',
      'Region',
      'AI Category',
      'AI Summary', 
      'AI Sentiment',
      'AI Urgency Score',
      'Opportunity Score'
    ].join(',')

    const csvRows = analyzedFeedback.map(feedback => [
      `"${feedback.id}"`,
      `"${new Date(feedback.createdAt).toLocaleDateString()}"`,
      `"${feedback.customerName || 'N/A'}"`,
      `"${feedback.customerEmail || 'N/A'}"`,
      `"${feedback.product || 'N/A'}"`,
      `"${feedback.content.replace(/"/g, '""')}"`,
      `"${feedback.severity}"`,
      `"${feedback.region}"`,
      `"${feedback.aiCategory?.replace(/_/g, ' ') || 'N/A'}"`,
      `"${feedback.aiSummary?.replace(/"/g, '""') || 'N/A'}"`,
      `"${feedback.aiSentiment || 'N/A'}"`,
      feedback.aiUrgencyScore || 'N/A',
      feedback.opportunityScore || 'N/A'
    ].join(','))

    const csvContent = [csvHeaders, ...csvRows].join('\n')
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `analyzed-feedback-export-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleFiltersChange = (newFilters: FilterType) => {
    setFilters(newFilters)
    setCurrentPage(1)
    fetchData(newFilters, searchQuery, 1)
  }

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    setCurrentPage(1)
    fetchData(filters, query, 1)
  }

  const handleFeedbackSelect = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedFeedback([...selectedFeedback, id])
    } else {
      setSelectedFeedback(selectedFeedback.filter(fid => fid !== id))
    }
  }

  const selectAllFeedback = () => {
    if (selectedFeedback.length === feedback.length) {
      setSelectedFeedback([])
    } else {
      setSelectedFeedback(feedback.map(f => f.id))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">AI Customer Feedback Analysis</h1>
              <p className="text-gray-600">Intelligent insights from customer feedback</p>
            </div>
            <div className="flex space-x-4">
              <button 
                onClick={() => setShowUpload(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Upload CSV
              </button>
              <button 
                onClick={() => setShowAnalysis(true)}
                disabled={selectedFeedback.length === 0}
                className={`px-4 py-2 rounded-md transition-colors ${
                  selectedFeedback.length > 0 
                    ? 'bg-green-600 text-white hover:bg-green-700' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Analyze Selected ({selectedFeedback.length})
              </button>
              <button
                onClick={downloadCurrentData}
                className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export Data</span>
              </button>
              <ResetButton onReset={() => fetchData(filters, searchQuery, 1)} />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <FeedbackFilters
              filters={filters}
              onFiltersChange={handleFiltersChange}
              products={products}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-md">
                    <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-1l-4 4z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Feedback</p>
                    <p className="text-2xl font-bold text-gray-900">{stats?.totalFeedback || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-red-100 rounded-md">
                    <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Critical Issues</p>
                    <p className="text-2xl font-bold text-gray-900">{stats?.criticalIssues || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-yellow-100 rounded-md">
                    <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Compliance Issues</p>
                    <p className="text-2xl font-bold text-gray-900">{stats?.complianceIssues || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-md">
                    <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Avg Opportunity Score</p>
                    <p className="text-2xl font-bold text-gray-900">{stats?.averageOpportunityScore?.toFixed(1) || '0.0'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            {stats && <FeedbackCharts stats={stats} />}

            {/* Search Bar */}
            <div className="bg-white rounded-lg shadow p-4">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search feedback content..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Feedback List */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Feedback List</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Showing {Math.min((currentPage - 1) * itemsPerPage + 1, totalFeedback)} - {Math.min(currentPage * itemsPerPage, totalFeedback)} of {totalFeedback} items
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={feedback.length > 0 && selectedFeedback.length === feedback.length}
                        onChange={selectAllFeedback}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Select Page</span>
                    </label>
                    <span className="text-sm text-gray-500">
                      {selectedFeedback.length} selected
                    </span>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-gray-200">
                {feedback.length > 0 ? (
                  feedback.map((item) => (
                    <div key={item.id} className="p-6">
                      <div className="flex items-start space-x-4">
                        <input
                          type="checkbox"
                          checked={selectedFeedback.includes(item.id)}
                          onChange={(e) => handleFeedbackSelect(item.id, e.target.checked)}
                          className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="flex-1">
                          <p className="text-gray-900 mb-2">{item.content}</p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span>{item.customerName || 'Anonymous'}</span>
                            <span>•</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              item.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                              item.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                              item.severity === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              {item.severity}
                            </span>
                            <span>•</span>
                            <span>{item.region}</span>
                            {item.aiCategory && (
                              <>
                                <span>•</span>
                                <span className="text-blue-600 font-medium">{item.aiCategory.replace(/_/g, ' ')}</span>
                              </>
                            )}
                            {item.aiSentiment && (
                              <>
                                <span>•</span>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  item.aiSentiment === 'POSITIVE' ? 'bg-green-100 text-green-800' :
                                  item.aiSentiment === 'NEGATIVE' ? 'bg-red-100 text-red-800' :
                                  'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {item.aiSentiment.toLowerCase()}
                                </span>
                              </>
                            )}
                          </div>
                          {item.aiSummary && (
                            <p className="text-sm text-gray-600 mt-1 italic">"{item.aiSummary}"</p>
                          )}
                        </div>
                        {item.opportunityScore && (
                          <div className="ml-4">
                            <div className={`text-lg font-semibold ${
                              item.opportunityScore >= 8 ? 'text-red-600' :
                              item.opportunityScore >= 6 ? 'text-orange-600' :
                              item.opportunityScore >= 4 ? 'text-yellow-600' :
                              'text-green-600'
                            }`}>
                              {item.opportunityScore.toFixed(1)}
                            </div>
                            <div className="text-xs text-gray-500">Score</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-gray-500">
                    No feedback data available
                  </div>
                )}
              </div>
              
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => fetchData(filters, searchQuery, currentPage - 1)}
                      disabled={currentPage === 1}
                      className={`px-3 py-1 rounded-md ${
                        currentPage === 1 
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      Previous
                    </button>
                    
                    {/* Page numbers */}
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => fetchData(filters, searchQuery, pageNum)}
                            className={`px-3 py-1 rounded-md ${
                              currentPage === pageNum
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>
                    
                    <button
                      onClick={() => fetchData(filters, searchQuery, currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className={`px-3 py-1 rounded-md ${
                        currentPage === totalPages 
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      Next
                    </button>
                  </div>
                  
                  <div className="text-sm text-gray-500">
                    Page {currentPage} of {totalPages}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      {showUpload && (
        <FileUpload
          onUploadComplete={(result) => {
            if (result.success) {
              fetchData(filters, searchQuery, 1)
            }
          }}
          onClose={() => setShowUpload(false)}
        />
      )}

      {showAnalysis && (
        <BatchAnalysis
          feedbackIds={selectedFeedback}
          onComplete={() => {
            fetchData(filters, searchQuery, currentPage)
            setSelectedFeedback([])
          }}
          isOpen={showAnalysis}
          onClose={() => setShowAnalysis(false)}
        />
      )}
    </div>
  )
}