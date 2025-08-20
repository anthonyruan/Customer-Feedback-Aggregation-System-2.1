'use client'

import { useState, useEffect } from 'react'
import { Brain, Loader2, CheckCircle, AlertCircle, Download } from 'lucide-react'

interface BatchAnalysisProps {
  feedbackIds: string[]
  onComplete: () => void
  isOpen: boolean
  onClose: () => void
}

export default function BatchAnalysis({ feedbackIds, onComplete, isOpen, onClose }: BatchAnalysisProps) {
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [failed, setFailed] = useState(0)
  const [result, setResult] = useState<any>(null)

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setAnalyzing(false)
      setProgress(0)
      setCompleted(0)
      setFailed(0)
      setResult(null)
    }
  }, [isOpen])

  const downloadResults = () => {
    if (!result || result.error) return

    // Create CSV content with analysis results
    const csvHeaders = [
      'Feedback ID',
      'Content',
      'AI Category', 
      'AI Summary',
      'AI Sentiment',
      'AI Urgency Score',
      'Opportunity Score',
      'Confidence'
    ].join(',')

    const csvRows = result.feedback?.map((feedback: any) => [
      `"${feedback.id}"`,
      `"${feedback.content.replace(/"/g, '""')}"`,
      `"${feedback.aiCategory?.replace(/_/g, ' ') || 'N/A'}"`,
      `"${feedback.aiSummary?.replace(/"/g, '""') || 'N/A'}"`,
      `"${feedback.aiSentiment || 'N/A'}"`,
      feedback.aiUrgencyScore || 'N/A',
      feedback.opportunityScore || 'N/A',
      result.analyses?.[result.feedback.indexOf(feedback)]?.confidence || 'N/A'
    ].join(','))

    const csvContent = [csvHeaders, ...(csvRows || [])].join('\n')
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `feedback-analysis-results-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const startAnalysis = async () => {
    if (feedbackIds.length === 0) {
      setResult({
        error: 'No feedback selected for analysis. Please select some feedback items first.'
      })
      return
    }

    setAnalyzing(true)
    setProgress(0)
    setCompleted(0)
    setFailed(0)
    setResult(null)

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return prev
          }
          return prev + Math.random() * 10
        })
      }, 500)

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          feedbackIds: feedbackIds
        }),
      })

      clearInterval(progressInterval)
      setProgress(100)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed')
      }

      setResult(data)
      setCompleted(data.processed || 0)
      setFailed(feedbackIds.length - (data.processed || 0))
      
      // Don't auto-close - let user choose to download or view results

    } catch (error) {
      console.error('Analysis error:', error)
      setResult({
        error: error instanceof Error ? error.message : 'Analysis failed'
      })
      setFailed(feedbackIds.length)
    } finally {
      setAnalyzing(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
            <Brain className="h-6 w-6 text-blue-600" />
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            AI Batch Analysis
          </h3>
          
          <p className="text-gray-600 mb-6">
            Analyze {feedbackIds.length} feedback item{feedbackIds.length !== 1 ? 's' : ''} with AI for:
          </p>

          <div className="text-left bg-gray-50 rounded-lg p-4 mb-6">
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Strategic categorization</li>
              <li>• Sentiment analysis</li>
              <li>• Smart summarization</li>
              <li>• Urgency scoring</li>
              <li>• Opportunity score calculation</li>
            </ul>
          </div>

          {!analyzing && !result && (
            <div className="space-y-3">
              <button
                onClick={startAnalysis}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              >
                Start Analysis
              </button>
              <button
                onClick={onClose}
                className="w-full bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}

          {analyzing && (
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              
              <p className="text-sm text-gray-600">
                Processing feedback with AI... {Math.round(progress)}%
              </p>
            </div>
          )}

          {result && !result.error && (
            <div className="space-y-4">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
              <div>
                <h4 className="text-lg font-semibold text-green-800">Analysis Complete!</h4>
                <p className="text-gray-600 mt-1">
                  Successfully analyzed {completed} feedback items
                  {failed > 0 && `, ${failed} failed`}
                </p>
                <p className="text-sm text-blue-600 mt-2">
                  💡 You can download the results first, then view them in the dashboard
                </p>
              </div>
              <div className="space-y-2">
                <button
                  onClick={downloadResults}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Results (CSV)</span>
                </button>
                <button
                  onClick={() => {
                    onComplete()
                    onClose()
                  }}
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
                >
                  View Results in Dashboard
                </button>
              </div>
            </div>
          )}

          {result?.error && (
            <div className="space-y-4">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
              <div>
                <h4 className="text-lg font-semibold text-red-800">Analysis Failed</h4>
                <p className="text-gray-600 mt-1">{result.error}</p>
              </div>
              <button
                onClick={onClose}
                className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}