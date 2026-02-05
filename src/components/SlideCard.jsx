import React, { useState } from 'react'
import StatusBadge from './StatusBadge'
import NotesEditor from './NotesEditor'

function SlideCard({ slide, onUpdate, expanded, onToggleExpand }) {
  const [localDecision, setLocalDecision] = useState(slide.userDecision || '')
  const [localNotes, setLocalNotes] = useState(slide.userNotes || '')
  const [saving, setSaving] = useState(false)
  const [showFullText, setShowFullText] = useState(false)

  const hasChanges = localDecision !== (slide.userDecision || '') ||
                     localNotes !== (slide.userNotes || '')

  const handleSave = async () => {
    setSaving(true)
    try {
      await onUpdate(slide.id, {
        userDecision: localDecision || null,
        userNotes: localNotes
      })
    } finally {
      setSaving(false)
    }
  }

  const decisionButtons = [
    { value: 'keep', label: 'Keep', className: 'bg-green-500 hover:bg-green-600' },
    { value: 'modify', label: 'Modify', className: 'bg-yellow-500 hover:bg-yellow-600' },
    { value: 'delete', label: 'Delete', className: 'bg-red-500 hover:bg-red-600' }
  ]

  const textPreview = slide.extractedText?.substring(0, 200) || 'No text extracted'
  const hasMoreText = (slide.extractedText?.length || 0) > 200

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${expanded ? 'col-span-full' : ''}`}>
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-500">
              Slide {slide.pageNumber || slide.id}
            </span>
            <StatusBadge status={slide.userDecision || 'pending'} />
          </div>
          <button
            onClick={() => onToggleExpand(slide.id)}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </div>

        {/* Thumbnail */}
        <div
          className={`bg-gray-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden cursor-pointer ${
            expanded ? 'h-96' : 'h-48'
          }`}
          onClick={() => onToggleExpand(slide.id)}
        >
          <img
            src={slide.thumbnail}
            alt={`Slide ${slide.pageNumber || slide.id}`}
            className="max-w-full max-h-full object-contain"
            onError={(e) => {
              e.target.style.display = 'none'
              e.target.parentElement.innerHTML = `<div class="text-gray-400 text-center p-4"><div class="text-4xl mb-2">📄</div><div>Slide ${slide.pageNumber || slide.id}</div><div class="text-xs">Thumbnail not available</div></div>`
            }}
          />
        </div>

        {/* Extracted Text */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-1">Extracted Text</h4>
          <div className="bg-gray-50 rounded p-2 text-sm text-gray-600 max-h-32 overflow-y-auto">
            {showFullText ? slide.extractedText : textPreview}
            {hasMoreText && !showFullText && '...'}
          </div>
          {hasMoreText && (
            <button
              onClick={() => setShowFullText(!showFullText)}
              className="text-xs text-blue-600 hover:text-blue-800 mt-1"
            >
              {showFullText ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>

        {/* AI Recommendation (if available) */}
        {slide.recommendation && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <h4 className="text-sm font-medium text-blue-800 mb-1">AI Recommendation</h4>
            <p className="text-sm text-blue-700">{slide.recommendation}</p>
          </div>
        )}

        {/* Decision Buttons */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Decision</h4>
          <div className="flex gap-2">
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

        {/* Notes */}
        <NotesEditor
          value={localNotes}
          onChange={setLocalNotes}
          label="Notes"
          placeholder="Add notes about changes needed..."
          rows={expanded ? 4 : 2}
        />

        {/* Save Button */}
        <div className="mt-4 flex justify-end">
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
      </div>
    </div>
  )
}

export default SlideCard
