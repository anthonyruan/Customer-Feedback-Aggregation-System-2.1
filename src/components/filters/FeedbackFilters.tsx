'use client'

import { useState } from 'react'
import { Filter, X, Search } from 'lucide-react'
import { FeedbackFilters as FilterType } from '@/types'
import { STRATEGIC_CATEGORIES, SEVERITY_LEVELS, REGIONS, SENTIMENT_TYPES } from '@/lib/constants'

interface FeedbackFiltersProps {
  filters: FilterType
  onFiltersChange: (filters: FilterType) => void
  products: string[]
}

export default function FeedbackFilters({ filters, onFiltersChange, products }: FeedbackFiltersProps) {
  const [isOpen, setIsOpen] = useState(true) // Default to open for better visibility

  const handleFilterChange = (key: keyof FilterType, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value
    })
  }

  const handleArrayFilter = (key: keyof FilterType, value: string, checked: boolean) => {
    const currentArray = (filters[key] as string[]) || []
    if (checked) {
      handleFilterChange(key, [...currentArray, value])
    } else {
      handleFilterChange(key, currentArray.filter(item => item !== value))
    }
  }

  const clearFilters = () => {
    onFiltersChange({})
  }

  const activeFilterCount = Object.values(filters).reduce((count, value) => {
    if (Array.isArray(value)) return count + value.length
    if (value) return count + 1
    return count
  }, 0)

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Filter Toggle */}
      <div className="p-4 border-b">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center">
            <Filter className="h-5 w-5 text-gray-500 mr-2" />
            <span className="font-medium text-gray-900">Filters</span>
            {activeFilterCount > 0 && (
              <span className="ml-2 bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </div>
          <div className="flex items-center space-x-2">
            {activeFilterCount > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  clearFilters()
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Clear all
              </button>
            )}
            <span className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </div>
        </button>
      </div>

      {/* Filter Options */}
      {isOpen && (
        <div className="p-4 space-y-6">
          {/* Strategic Categories */}
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Strategic Categories</h4>
            <div className="space-y-2">
              {STRATEGIC_CATEGORIES.map(category => (
                <label key={category} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(filters.categories || []).includes(category)}
                    onChange={(e) => handleArrayFilter('categories', category, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{category}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Severity Levels */}
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Severity</h4>
            <div className="space-y-2">
              {Object.keys(SEVERITY_LEVELS).map(severity => (
                <label key={severity} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(filters.severities || []).includes(severity as any)}
                    onChange={(e) => handleArrayFilter('severities', severity, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{SEVERITY_LEVELS[severity as keyof typeof SEVERITY_LEVELS].label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Regions */}
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Regions</h4>
            <div className="space-y-2">
              {Object.keys(REGIONS).map(region => (
                <label key={region} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(filters.regions || []).includes(region as any)}
                    onChange={(e) => handleArrayFilter('regions', region, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{REGIONS[region as keyof typeof REGIONS].label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Products */}
          {products.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Products</h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {products.map(product => (
                  <label key={product} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={(filters.products || []).includes(product)}
                      onChange={(e) => handleArrayFilter('products', product, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">{product}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Sentiments */}
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Sentiment</h4>
            <div className="space-y-2">
              {SENTIMENT_TYPES.map(sentiment => (
                <label key={sentiment} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(filters.sentiments || []).includes(sentiment)}
                    onChange={(e) => handleArrayFilter('sentiments', sentiment, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700 capitalize">{sentiment}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}