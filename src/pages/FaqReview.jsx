import React, { useState, useEffect } from 'react'
import FaqCard from '../components/FaqCard'

function FaqReview() {
  const [faqs, setFaqs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const [stats, setStats] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newFaq, setNewFaq] = useState({ topic: '', question: '', answerPoints: '' })
  const [generatingAll, setGeneratingAll] = useState(false)
  const [scanningNotes, setScanningNotes] = useState(false)
  const [showCallNotesModal, setShowCallNotesModal] = useState(false)
  const [callNotesText, setCallNotesText] = useState('')

  useEffect(() => {
    fetchFaqs()
    fetchStats()
  }, [filter])

  const fetchFaqs = async () => {
    try {
      setLoading(true)
      let url = '/api/faqs?limit=100'
      if (filter !== 'all') url += `&status=${filter}`

      const res = await fetch(url)
      if (!res.ok) throw new Error('Failed to fetch FAQs')
      const data = await res.json()
      setFaqs(data.faqs || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/faqs/stats/summary')
      if (res.ok) {
        setStats(await res.json())
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    }
  }

  const handleUpdate = async (id, updates) => {
    try {
      const res = await fetch(`/api/faqs/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!res.ok) throw new Error('Failed to update FAQ')

      const data = await res.json()

      // Update local state
      setFaqs(prev => prev.map(f =>
        f.id === id ? { ...f, ...data.faq } : f
      ))

      // Refresh stats
      fetchStats()
    } catch (err) {
      alert('Failed to save: ' + err.message)
    }
  }

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/faqs/${id}`, {
        method: 'DELETE'
      })
      if (!res.ok) throw new Error('Failed to delete FAQ')

      // Remove from local state
      setFaqs(prev => prev.filter(f => f.id !== id))

      // Refresh stats
      fetchStats()
    } catch (err) {
      alert('Failed to delete: ' + err.message)
    }
  }

  const handleGenerateSuggestion = async (id) => {
    try {
      const res = await fetch(`/api/faqs/${id}/suggest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to generate suggestion')
      }

      const data = await res.json()

      // Update local state with the new suggestion
      setFaqs(prev => prev.map(f =>
        f.id === id ? { ...f, suggestedAnswer: data.suggestedAnswer } : f
      ))
    } catch (err) {
      alert('Failed to generate suggestion: ' + err.message)
    }
  }

  const handleGenerateAllSuggestions = async () => {
    if (!confirm('This will generate AI suggestions for all FAQs. This may take a few minutes. Continue?')) {
      return
    }
    setGeneratingAll(true)
    try {
      const res = await fetch('/api/faqs/generate-all-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to generate suggestions')
      }

      const data = await res.json()
      alert(`Generated ${data.success} suggestions. ${data.failed} failed.`)

      // Refresh FAQs to get the new suggestions
      fetchFaqs()
    } catch (err) {
      alert('Failed to generate suggestions: ' + err.message)
    } finally {
      setGeneratingAll(false)
    }
  }

  const handleScanCallNotes = async () => {
    if (!callNotesText.trim()) {
      alert('Please paste your call notes first.')
      return
    }
    setScanningNotes(true)
    try {
      const res = await fetch('/api/faqs/analyze-call-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callNotes: callNotesText })
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to scan call notes')
      }

      const data = await res.json()
      alert(`${data.message}`)

      // Clear and close modal
      setCallNotesText('')
      setShowCallNotesModal(false)

      // Refresh FAQs and stats
      fetchFaqs()
      fetchStats()
    } catch (err) {
      alert('Failed to scan call notes: ' + err.message)
    } finally {
      setScanningNotes(false)
    }
  }

  const handleAddFaq = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/faqs/new', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFaq)
      })
      if (!res.ok) throw new Error('Failed to create FAQ')

      const data = await res.json()

      // Add to local state
      setFaqs(prev => [data.faq, ...prev])

      // Reset form
      setNewFaq({ topic: '', question: '', answerPoints: '' })
      setShowAddForm(false)

      // Refresh stats
      fetchStats()
    } catch (err) {
      alert('Failed to create FAQ: ' + err.message)
    }
  }

  const filterOptions = [
    { value: 'all', label: 'All FAQs' },
    { value: 'pending', label: 'Pending' },
    { value: 'keep', label: 'Keep' },
    { value: 'modify', label: 'Modify' },
    { value: 'delete', label: 'Delete' }
  ]

  if (loading && faqs.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading FAQs...</div>
      </div>
    )
  }

  if (error && faqs.length === 0) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-800 mb-4">{error}</p>
        <p className="text-sm text-red-600">
          Make sure to run: <code className="bg-red-100 px-2 py-1 rounded">npm run extract:faqs</code>
        </p>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">FAQ Review</h2>
          {stats && (
            <p className="text-sm text-gray-500 mt-1">
              {stats.reviewed} of {stats.total} reviewed
              ({Math.round((stats.reviewed / stats.total) * 100)}% complete)
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Scan Call Notes Button */}
          <button
            onClick={() => setShowCallNotesModal(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
          >
            Scan Call Notes for New FAQs
          </button>

          {/* Generate All Suggestions Button */}
          <button
            onClick={handleGenerateAllSuggestions}
            disabled={generatingAll}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:bg-blue-300"
          >
            {generatingAll ? 'Generating...' : 'Generate All Suggestions'}
          </button>

          {/* Add New FAQ Button */}
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
          >
            + Add New FAQ
          </button>

          {/* Status Filter */}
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

      {/* Add New FAQ Form */}
      {showAddForm && (
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Add New FAQ</h3>
          <form onSubmit={handleAddFaq} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Topic</label>
                <input
                  type="text"
                  value={newFaq.topic}
                  onChange={(e) => setNewFaq({ ...newFaq, topic: e.target.value })}
                  placeholder="Enter topic..."
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                <input
                  type="text"
                  value={newFaq.question}
                  onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                  placeholder="Enter question..."
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Answer Points</label>
              <textarea
                value={newFaq.answerPoints}
                onChange={(e) => setNewFaq({ ...newFaq, answerPoints: e.target.value })}
                placeholder="Enter answer points..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add FAQ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Call Notes Modal */}
      {showCallNotesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Scan Call Notes for New FAQs</h3>
            <p className="text-sm text-gray-600 mb-4">
              Paste your investor call notes below. AI will analyze them to identify questions or topics
              that are not already covered by existing FAQs.
            </p>
            <textarea
              value={callNotesText}
              onChange={(e) => setCallNotesText(e.target.value)}
              placeholder="Paste your investor call notes here..."
              rows={12}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowCallNotesModal(false)
                  setCallNotesText('')
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
                disabled={scanningNotes}
              >
                Cancel
              </button>
              <button
                onClick={handleScanCallNotes}
                disabled={scanningNotes || !callNotesText.trim()}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:bg-purple-300"
              >
                {scanningNotes ? 'Analyzing...' : 'Analyze Call Notes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Bar */}
      {stats && (
        <div className="flex gap-4 mb-6 text-sm flex-wrap">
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

      {/* FAQs List */}
      {faqs.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No FAQs found matching the filter.
        </div>
      ) : (
        <div className="space-y-4">
          {faqs.map(faq => (
            <FaqCard
              key={faq.id}
              faq={faq}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
              onGenerateSuggestion={handleGenerateSuggestion}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default FaqReview
