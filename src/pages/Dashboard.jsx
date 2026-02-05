import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

function StatCard({ title, value, subtitle, color, icon }) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-800',
    green: 'bg-green-50 border-green-200 text-green-800',
    red: 'bg-red-50 border-red-200 text-red-800',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    gray: 'bg-gray-50 border-gray-200 text-gray-800'
  }

  return (
    <div className={`rounded-lg border p-4 ${colorClasses[color] || colorClasses.gray}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium opacity-80">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs opacity-70 mt-1">{subtitle}</p>}
        </div>
        {icon && <span className="text-3xl opacity-50">{icon}</span>}
      </div>
    </div>
  )
}

function ProgressBar({ label, value, max, color }) {
  const percentage = max > 0 ? Math.round((value / max) * 100) : 0

  const colorClasses = {
    green: 'bg-green-500',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    blue: 'bg-blue-500'
  }

  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-medium">{value} ({percentage}%)</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClasses[color] || colorClasses.blue} transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

function Dashboard() {
  const [slideStats, setSlideStats] = useState(null)
  const [faqStats, setFaqStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [slidesRes, faqsRes] = await Promise.all([
        fetch('/api/slides/stats/summary'),
        fetch('/api/faqs/stats/summary')
      ])

      if (slidesRes.ok) setSlideStats(await slidesRes.json())
      if (faqsRes.ok) setFaqStats(await faqsRes.json())
    } catch (err) {
      setError('Failed to load data. Make sure the server is running and extraction scripts have been run.')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const res = await fetch('/api/export')
      const data = await res.json()

      // Download as JSON file
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gather-review-export-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert('Export failed: ' + err.message)
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    )
  }

  if (error && !slideStats && !faqStats) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-800 mb-4">{error}</p>
        <p className="text-sm text-red-600">
          Run the following commands to extract data:
        </p>
        <code className="block mt-2 bg-red-100 p-2 rounded text-sm">
          npm run extract:all
        </code>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400"
        >
          {exporting ? 'Exporting...' : 'Export Decisions'}
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Slides"
          value={slideStats?.total || 0}
          subtitle={`${slideStats?.reviewed || 0} reviewed`}
          color="blue"
          icon="📊"
        />
        <StatCard
          title="Total FAQs"
          value={faqStats?.total || 0}
          subtitle={`${faqStats?.reviewed || 0} reviewed`}
          color="blue"
          icon="❓"
        />
        <StatCard
          title="Pending Review"
          value={(slideStats?.pending || 0) + (faqStats?.pending || 0)}
          subtitle="items remaining"
          color="yellow"
          icon="⏳"
        />
        <StatCard
          title="Completion"
          value={`${Math.round(
            (((slideStats?.reviewed || 0) + (faqStats?.reviewed || 0)) /
            ((slideStats?.total || 1) + (faqStats?.total || 1))) * 100
          )}%`}
          subtitle="overall progress"
          color="green"
          icon="✓"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Slides Progress */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Slides Review Progress</h3>
            <Link to="/slides" className="text-sm text-blue-600 hover:text-blue-800">
              Review Slides →
            </Link>
          </div>
          {slideStats && (
            <>
              <ProgressBar
                label="Keep"
                value={slideStats.byDecision?.keep || 0}
                max={slideStats.total}
                color="green"
              />
              <ProgressBar
                label="Modify"
                value={slideStats.byDecision?.modify || 0}
                max={slideStats.total}
                color="yellow"
              />
              <ProgressBar
                label="Delete"
                value={slideStats.byDecision?.delete || 0}
                max={slideStats.total}
                color="red"
              />
              <ProgressBar
                label="Pending"
                value={slideStats.pending || 0}
                max={slideStats.total}
                color="blue"
              />
            </>
          )}
        </div>

        {/* FAQs Progress */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">FAQs Review Progress</h3>
            <Link to="/faqs" className="text-sm text-blue-600 hover:text-blue-800">
              Review FAQs →
            </Link>
          </div>
          {faqStats && (
            <>
              <ProgressBar
                label="Keep"
                value={faqStats.byDecision?.keep || 0}
                max={faqStats.total}
                color="green"
              />
              <ProgressBar
                label="Modify"
                value={faqStats.byDecision?.modify || 0}
                max={faqStats.total}
                color="yellow"
              />
              <ProgressBar
                label="Delete"
                value={faqStats.byDecision?.delete || 0}
                max={faqStats.total}
                color="red"
              />
              <ProgressBar
                label="Pending"
                value={faqStats.pending || 0}
                max={faqStats.total}
                color="blue"
              />
            </>
          )}
        </div>
      </div>

    </div>
  )
}

export default Dashboard
