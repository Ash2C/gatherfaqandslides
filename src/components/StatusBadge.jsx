import React from 'react'

const statusConfig = {
  keep: {
    label: 'Keep',
    className: 'bg-green-100 text-green-800 border-green-300'
  },
  delete: {
    label: 'Delete',
    className: 'bg-red-100 text-red-800 border-red-300'
  },
  modify: {
    label: 'Modify',
    className: 'bg-yellow-100 text-yellow-800 border-yellow-300'
  },
  pending: {
    label: 'Pending',
    className: 'bg-gray-100 text-gray-600 border-gray-300'
  }
}

function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.pending

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.className}`}>
      {config.label}
    </span>
  )
}

export default StatusBadge
