import React, { useState, useEffect } from 'react'
import SlideCard from '../components/SlideCard'

function SlidesReview() {
  const [slides, setSlides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const [expandedSlide, setExpandedSlide] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [stats, setStats] = useState(null)

  useEffect(() => {
    fetchSlides()
    fetchStats()
  }, [filter])

  const fetchSlides = async () => {
    try {
      setLoading(true)
      const statusParam = filter !== 'all' ? `?status=${filter}&limit=100` : '?limit=100'
      const res = await fetch(`/api/slides${statusParam}`)
      if (!res.ok) throw new Error('Failed to fetch slides')
      const data = await res.json()
      setSlides(data.slides || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/slides/stats/summary')
      if (res.ok) {
        setStats(await res.json())
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    }
  }

  const handleUpdate = async (id, updates) => {
    try {
      const res = await fetch(`/api/slides/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!res.ok) throw new Error('Failed to update slide')

      const data = await res.json()

      // Update local state
      setSlides(prev => prev.map(s =>
        s.id === id ? { ...s, ...data.slide } : s
      ))

      // Refresh stats
      fetchStats()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleToggleExpand = (id) => {
    setExpandedSlide(expandedSlide === id ? null : id)
  }

  const filterOptions = [
    { value: 'all', label: 'All Slides' },
    { value: 'pending', label: 'Pending' },
    { value: 'keep', label: 'Keep' },
    { value: 'modify', label: 'Modify' },
    { value: 'delete', label: 'Delete' }
  ]

  if (loading && slides.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading slides...</div>
      </div>
    )
  }

  if (error && slides.length === 0) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-800 mb-4">{error}</p>
        <p className="text-sm text-red-600">
          Make sure to run: <code className="bg-red-100 px-2 py-1 rounded">npm run extract:slides</code>
        </p>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Slides Review</h2>
          {stats && (
            <p className="text-sm text-gray-500 mt-1">
              {stats.reviewed} of {stats.total} reviewed
              ({Math.round((stats.reviewed / stats.total) * 100)}% complete)
            </p>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                viewMode === 'grid' ? 'bg-white shadow text-gray-800' : 'text-gray-500'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                viewMode === 'list' ? 'bg-white shadow text-gray-800' : 'text-gray-500'
              }`}
            >
              List
            </button>
          </div>

          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {filterOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="flex gap-4 mb-6 text-sm">
          <span className="px-3 py-1 bg-gray-100 rounded-full">
            Total: {stats.total}
          </span>
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full">
            Keep: {stats.byDecision?.keep || 0}
          </span>
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full">
            Modify: {stats.byDecision?.modify || 0}
          </span>
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full">
            Delete: {stats.byDecision?.delete || 0}
          </span>
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full">
            Pending: {stats.pending || 0}
          </span>
        </div>
      )}

      {/* Slides Grid/List */}
      {slides.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No slides found matching the filter.
        </div>
      ) : (
        <div className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'space-y-4'
        }>
          {slides.map(slide => (
            <SlideCard
              key={slide.id}
              slide={slide}
              onUpdate={handleUpdate}
              expanded={expandedSlide === slide.id}
              onToggleExpand={handleToggleExpand}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default SlidesReview
