# Gather FAQ & Slides Review Tool

A React + Node.js web application for reviewing and managing Gather's investor presentation slides and FAQs, with AI-powered recommendations based on the latest Company Vision.

## Quick Start

```bash
# Install dependencies
npm install

# Extract data from source documents
npm run extract:all

# Start the application (server + client)
npm run dev
```

Then open http://localhost:3000 in your browser.

## Features

### Dashboard
- Overview of review progress
- Summary statistics for slides and FAQs
- Quick access to pending items
- Export decisions functionality

### Slides Review
- Grid/list view of all slides as thumbnails
- Mark slides as: Keep, Delete, or Modify
- Add notes explaining changes needed
- Filter by review status

### FAQ Review
- Filterable by topic and status
- Mark FAQs as: Keep, Delete, or Modify
- Edit answers directly when modifying
- Add new FAQs
- Delete unwanted FAQs

## Project Structure

```
GatherFAQandSlides/
├── docs/                    # Source documents
│   ├── INTERNAL Copy - Old Nov2026 Gather Deck Slides.pdf
│   ├── Latest Gather Company Vision 4Feb2026.pdf
│   └── Investor FAQ (Oct 2025).xlsx
├── data/                    # Extracted JSON data
│   ├── slides.json
│   ├── faqs.json
│   └── vision-summary.json
├── public/
│   └── slides/              # Generated slide thumbnails
├── src/                     # React frontend
│   ├── components/
│   ├── pages/
│   ├── App.jsx
│   └── index.jsx
├── server/                  # Express backend
│   ├── index.js
│   ├── routes/
│   └── scripts/
└── package.json
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/slides | List all slides |
| GET | /api/slides/:id | Get single slide |
| POST | /api/slides/:id | Update slide decision |
| GET | /api/slides/stats/summary | Get slide statistics |
| GET | /api/faqs | List all FAQs |
| GET | /api/faqs/:id | Get single FAQ |
| POST | /api/faqs/:id | Update FAQ decision |
| POST | /api/faqs/new | Create new FAQ |
| DELETE | /api/faqs/:id | Delete FAQ |
| GET | /api/faqs/topics | Get list of topics |
| GET | /api/faqs/stats/summary | Get FAQ statistics |
| GET | /api/vision | Get vision summary |
| GET | /api/export | Export all decisions |

## Scripts

- `npm run extract:faqs` - Extract FAQs from Excel file
- `npm run extract:vision` - Parse Company Vision PDF
- `npm run extract:slides` - Extract slides from PDF
- `npm run extract:all` - Run all extraction scripts
- `npm run server` - Start Express server only
- `npm run client` - Start Vite dev server only
- `npm run dev` - Start both server and client
- `npm run build` - Build for production

## Data Persistence

All review decisions are automatically saved to JSON files in the `data/` directory. Changes persist across sessions.

## Requirements

- Node.js 18+
- For thumbnail generation: GraphicsMagick or ImageMagick (optional)
