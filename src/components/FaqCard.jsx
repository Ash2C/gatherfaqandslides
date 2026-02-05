import React, { useState } from 'react'
import StatusBadge from './StatusBadge'
import NotesEditor from './NotesEditor'

function FaqCard({ faq, onUpdate, onDelete, onGenerateSuggestion, isSelected, onToggleSelect }) {
  const [localDecision, setLocalDecision] = useState(faq.userDecision || '')
  const [localNotes, setLocalNotes] = useState(faq.userNotes || '')
  const [localModifiedAnswer, setLocalModifiedAnswer] = useState(faq.modifiedAnswer || '')
  const [localQuestion, setLocalQuestion] = useState(faq.question || '')
  const [editingQuestion, setEditingQuestion] = useState(false)
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [generatingSuggestion, setGeneratingSuggestion] = useState(false)

  const hasChanges = localDecision !== (faq.userDecision || '') ||
                     localNotes !== (faq.userNotes || '') ||
                     localModifiedAnswer !== (faq.modifiedAnswer || '') ||
                     localQuestion !== (faq.question || '')

  const handleSave = async () => {
    setSaving(true)
    try {
      await onUpdate(faq.id, {
        userDecision: localDecision || null,
        userNotes: localNotes,
        modifiedAnswer: localModifiedAnswer || null,
        question: localQuestion
      })
      setEditingQuestion(false)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (confirmDelete) {
      await onDelete(faq.id)
    } else {
      setConfirmDelete(true)
      setTimeout(() => setConfirmDelete(false), 3000)
    }
  }

  const handleGenerateSuggestion = async () => {
    setGeneratingSuggestion(true)
    try {
      await onGenerateSuggestion(faq.id)
    } finally {
      setGeneratingSuggestion(false)
    }
  }

  const useSuggestedAnswer = () => {
    setLocalModifiedAnswer(faq.suggestedAnswer)
    setLocalDecision('modify')
  }

  const decisionButtons = [
    { value: 'keep', label: 'Keep', className: 'bg-green-500 hover:bg-green-600' },
    { value: 'modify', label: 'Modify', className: 'bg-yellow-500 hover:bg-yellow-600' },
    { value: 'delete', label: 'Delete', className: 'bg-red-500 hover:bg-red-600' }
  ]

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${isSelected ? 'ring-2 ring-blue-500' : ''}`}>
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(faq.id)}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs font-semibold text-gray-500">
              #{faq.id}
            </span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
              {faq.topic}
            </span>
            <StatusBadge status={faq.userDecision || 'pending'} />
            {faq.isNew && (
              <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                New
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                confirmDelete
                  ? 'bg-red-600 text-white'
                  : 'text-red-500 hover:bg-red-50'
              }`}
            >
              {confirmDelete ? 'Confirm?' : 'Delete'}
            </button>
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {expanded ? 'Collapse' : 'Expand'}
            </button>
          </div>
        </div>

        {/* Question */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-sm font-medium text-gray-700">Question</h4>
            {!editingQuestion && (
              <button
                onClick={() => setEditingQuestion(true)}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                Edit
              </button>
            )}
          </div>
          {editingQuestion ? (
            <textarea
              value={localQuestion}
              onChange={(e) => setLocalQuestion(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-medium"
              rows={2}
            />
          ) : (
            <p className="text-gray-900 font-medium">{localQuestion}</p>
          )}
        </div>

        {/* Answers - Current and Suggested side by side */}
        <div className="mb-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Current Answer */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-1">Current Answer</h4>
            <div className="bg-gray-50 rounded p-3 text-sm text-gray-600 whitespace-pre-wrap min-h-[80px]">
              {faq.answerPoints || 'No answer provided'}
            </div>
          </div>

          {/* Suggested Answer */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-sm font-medium text-blue-700">AI Suggested Answer</h4>
              {faq.suggestedAnswer && (
                <button
                  onClick={useSuggestedAnswer}
                  className="text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Use this
                </button>
              )}
            </div>
            {faq.suggestedAnswer ? (
              <div className="bg-blue-50 rounded p-3 text-sm text-blue-800 whitespace-pre-wrap min-h-[80px]">
                {faq.suggestedAnswer}
              </div>
            ) : (
              <div className="bg-gray-100 rounded p-3 text-sm text-gray-400 min-h-[80px] flex items-center justify-center">
                <button
                  onClick={handleGenerateSuggestion}
                  disabled={generatingSuggestion}
                  className="px-3 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-blue-300 text-xs"
                >
                  {generatingSuggestion ? 'Generating...' : 'Generate Suggestion'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* AI Recommendation (if available) */}
        {faq.recommendation && (
          <div className="mb-4 p-3 bg-purple-50 rounded-lg">
            <h4 className="text-sm font-medium text-purple-800 mb-1">Review Note</h4>
            <p className="text-sm text-purple-700">{faq.recommendation}</p>
          </div>
        )}

        {expanded && (
          <>
            {/* Decision Buttons */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Decision</h4>
              <div className="flex gap-2 flex-wrap">
                {decisionButtons.map(btn => (
                  <button
                    key={btn.value}
                    onClick={() => setLocalDecision(btn.value)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors ${
                      localDecision === btn.value
                        ? btn.className
                        : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
                {localDecision && (
                  <button
                    onClick={() => setLocalDecision('')}
                    className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Modified Answer (shown when decision is 'modify') */}
            {localDecision === 'modify' && (
              <div className="mb-4">
                <NotesEditor
                  value={localModifiedAnswer}
                  onChange={setLocalModifiedAnswer}
                  label="Modified Answer"
                  placeholder="Enter the updated answer..."
                  rows={5}
                />
              </div>
            )}

            {/* Notes */}
            <NotesEditor
              value={localNotes}
              onChange={setLocalNotes}
              label="Notes"
              placeholder="Add notes about this FAQ..."
              rows={2}
            />

            {/* Action Buttons */}
            <div className="mt-4 flex justify-between items-center">
              <button
                onClick={handleGenerateSuggestion}
                disabled={generatingSuggestion}
                className="px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg disabled:text-blue-300"
              >
                {generatingSuggestion ? 'Generating...' : faq.suggestedAnswer ? 'Regenerate Suggestion' : 'Generate Suggestion'}
              </button>
              <button
                onClick={handleSave}
                disabled={!hasChanges || saving}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  hasChanges
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </>
        )}

        {/* Quick Actions when collapsed */}
        {!expanded && (
          <div className="flex gap-2 mt-3">
            {decisionButtons.map(btn => (
              <button
                key={btn.value}
                onClick={async () => {
                  setLocalDecision(btn.value)
                  setSaving(true)
                  try {
                    await onUpdate(faq.id, { userDecision: btn.value })
                  } finally {
                    setSaving(false)
                  }
                }}
                className={`px-3 py-1.5 rounded text-xs font-medium text-white transition-colors ${
                  faq.userDecision === btn.value
                    ? btn.className
                    : 'bg-gray-300 hover:bg-gray-400'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default FaqCard
