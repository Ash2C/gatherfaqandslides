const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '../../data/slides.json');

// Helper to read slides data
function readSlides() {
  if (!fs.existsSync(DATA_FILE)) {
    return { metadata: {}, slides: [] };
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

// Helper to write slides data
function writeSlides(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// GET /api/slides - List all slides
router.get('/', (req, res) => {
  try {
    const data = readSlides();
    const { status, page = 1, limit = 20 } = req.query;

    let slides = data.slides;

    // Filter by status if provided
    if (status) {
      if (status === 'pending') {
        slides = slides.filter(s => !s.userDecision);
      } else {
        slides = slides.filter(s => s.userDecision === status);
      }
    }

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedSlides = slides.slice(startIndex, endIndex);

    res.json({
      metadata: data.metadata,
      total: slides.length,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(slides.length / limit),
      slides: paginatedSlides
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/slides/:id - Get single slide
router.get('/:id', (req, res) => {
  try {
    const data = readSlides();
    const slide = data.slides.find(s => s.id === parseInt(req.params.id));

    if (!slide) {
      return res.status(404).json({ error: 'Slide not found' });
    }

    res.json(slide);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/slides/:id - Update slide decision
router.post('/:id', (req, res) => {
  try {
    const data = readSlides();
    const slideIndex = data.slides.findIndex(s => s.id === parseInt(req.params.id));

    if (slideIndex === -1) {
      return res.status(404).json({ error: 'Slide not found' });
    }

    const { userDecision, userNotes, recommendation } = req.body;

    // Validate decision
    if (userDecision && !['keep', 'delete', 'modify'].includes(userDecision)) {
      return res.status(400).json({ error: 'Invalid decision. Must be: keep, delete, or modify' });
    }

    // Update slide
    if (userDecision !== undefined) {
      data.slides[slideIndex].userDecision = userDecision;
      data.slides[slideIndex].status = userDecision ? 'reviewed' : 'pending';
    }
    if (userNotes !== undefined) {
      data.slides[slideIndex].userNotes = userNotes;
    }
    if (recommendation !== undefined) {
      data.slides[slideIndex].recommendation = recommendation;
    }

    data.slides[slideIndex].updatedAt = new Date().toISOString();

    writeSlides(data);

    res.json({
      message: 'Slide updated successfully',
      slide: data.slides[slideIndex]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/slides/stats - Get slide statistics
router.get('/stats/summary', (req, res) => {
  try {
    const data = readSlides();
    const slides = data.slides;

    const stats = {
      total: slides.length,
      reviewed: slides.filter(s => s.userDecision).length,
      pending: slides.filter(s => !s.userDecision).length,
      byDecision: {
        keep: slides.filter(s => s.userDecision === 'keep').length,
        delete: slides.filter(s => s.userDecision === 'delete').length,
        modify: slides.filter(s => s.userDecision === 'modify').length
      }
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
