require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const slidesRoutes = require('./routes/slides');
const faqsRoutes = require('./routes/faqs');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files (slide thumbnails)
app.use('/slides', express.static(path.join(__dirname, '../public/slides')));

// API Routes
app.use('/api/slides', slidesRoutes);
app.use('/api/faqs', faqsRoutes);

// Vision endpoint
app.get('/api/vision', (req, res) => {
  const fs = require('fs');
  const visionPath = path.join(__dirname, '../data/vision-summary.json');

  try {
    if (!fs.existsSync(visionPath)) {
      return res.status(404).json({ error: 'Vision summary not found. Run npm run extract:vision first.' });
    }
    const data = JSON.parse(fs.readFileSync(visionPath, 'utf8'));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export decisions endpoint
app.get('/api/export', (req, res) => {
  const fs = require('fs');
  const slidesPath = path.join(__dirname, '../data/slides.json');
  const faqsPath = path.join(__dirname, '../data/faqs.json');

  try {
    const slides = fs.existsSync(slidesPath)
      ? JSON.parse(fs.readFileSync(slidesPath, 'utf8'))
      : { slides: [] };

    const faqs = fs.existsSync(faqsPath)
      ? JSON.parse(fs.readFileSync(faqsPath, 'utf8'))
      : { faqs: [] };

    const exportData = {
      exportedAt: new Date().toISOString(),
      summary: {
        slides: {
          total: slides.slides.length,
          keep: slides.slides.filter(s => s.userDecision === 'keep').length,
          delete: slides.slides.filter(s => s.userDecision === 'delete').length,
          modify: slides.slides.filter(s => s.userDecision === 'modify').length,
          pending: slides.slides.filter(s => !s.userDecision).length
        },
        faqs: {
          total: faqs.faqs.length,
          keep: faqs.faqs.filter(f => f.userDecision === 'keep').length,
          delete: faqs.faqs.filter(f => f.userDecision === 'delete').length,
          modify: faqs.faqs.filter(f => f.userDecision === 'modify').length,
          pending: faqs.faqs.filter(f => !f.userDecision).length
        }
      },
      slidesDecisions: slides.slides.filter(s => s.userDecision).map(s => ({
        id: s.id,
        pageNumber: s.pageNumber,
        decision: s.userDecision,
        notes: s.userNotes,
        extractedText: s.extractedText.substring(0, 200) + '...'
      })),
      faqsDecisions: faqs.faqs.filter(f => f.userDecision).map(f => ({
        id: f.id,
        topic: f.topic,
        question: f.question,
        decision: f.userDecision,
        notes: f.userNotes,
        modifiedAnswer: f.modifiedAnswer
      }))
    };

    res.json(exportData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('API endpoints:');
  console.log('  GET  /api/slides      - List all slides');
  console.log('  POST /api/slides/:id  - Update slide decision');
  console.log('  GET  /api/faqs        - List all FAQs');
  console.log('  POST /api/faqs/:id    - Update FAQ decision');
  console.log('  POST /api/faqs/new    - Create new FAQ');
  console.log('  DELETE /api/faqs/:id  - Delete FAQ');
  console.log('  GET  /api/vision      - Get vision summary');
  console.log('  GET  /api/export      - Export all decisions');
});
