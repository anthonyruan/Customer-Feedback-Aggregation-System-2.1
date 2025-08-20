'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react'

interface UploadResult {
  success: boolean
  processed: number
  failed: number
  errors?: string[]
}

interface FileUploadProps {
  onUploadComplete?: (result: UploadResult) => void
  onClose?: () => void
}

export default function FileUpload({ onUploadComplete, onClose }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }, [])

  const handleFile = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      alert('请选择CSV文件')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('文件大小不能超过10MB')
      return
    }

    setUploading(true)
    setUploadResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '上传失败')
      }

      setUploadResult(result)
      // Don't auto-call onUploadComplete here - let user choose
    } catch (error) {
      console.error('Upload error:', error)
      setUploadResult({
        success: false,
        processed: 0,
        failed: 1,
        errors: [error instanceof Error ? error.message : '上传失败'],
      })
    } finally {
      setUploading(false)
    }
  }

  const onButtonClick = () => {
    fileInputRef.current?.click()
  }

  const downloadTemplate = async () => {
    try {
      const response = await fetch('/api/upload')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'feedback_template.csv'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Download template error:', error)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Upload CSV File</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!uploadResult ? (
          <div>
            <div
              className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                dragActive
                  ? 'border-blue-400 bg-blue-50'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={uploading}
              />
              
              <div className="text-center">
                <Upload className={`mx-auto h-12 w-12 ${uploading ? 'text-gray-400' : 'text-gray-400'}`} />
                <div className="mt-4">
                  <p className="text-sm text-gray-600">
                    {uploading ? 'Uploading...' : 'Drag and drop your CSV file here, or'}
                  </p>
                  <button
                    type="button"
                    onClick={onButtonClick}
                    disabled={uploading}
                    className="mt-2 text-blue-600 hover:text-blue-500 font-medium disabled:text-gray-400"
                  >
                    browse files
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  CSV files up to 10MB
                </p>
              </div>

              {uploading && (
                <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-sm text-gray-600 mt-2">Processing...</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 text-center">
              <button
                onClick={downloadTemplate}
                className="text-sm text-blue-600 hover:text-blue-500 flex items-center justify-center mx-auto"
              >
                <FileText className="h-4 w-4 mr-1" />
                Download CSV Template
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center">
            {uploadResult.success ? (
              <div>
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                <h4 className="text-lg font-semibold text-green-800 mt-2">Upload Successful!</h4>
                <p className="text-gray-600 mt-1">
                  {uploadResult.processed} records processed successfully
                  {uploadResult.failed > 0 && `, ${uploadResult.failed} failed`}
                </p>
              </div>
            ) : (
              <div>
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
                <h4 className="text-lg font-semibold text-red-800 mt-2">Upload Failed</h4>
                <p className="text-gray-600 mt-1">
                  {uploadResult.errors?.[0] || 'Unknown error occurred'}
                </p>
              </div>
            )}
            
            <div className="space-y-2 mt-4">
              <button
                onClick={() => {
                  onUploadComplete?.(uploadResult)
                  onClose?.()
                }}
                className="w-full bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
              >
                View Results in Dashboard
              </button>
              <button
                onClick={onClose}
                className="w-full bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}