const express = require('express');
const fs = require('fs');
const path = require('path');
const { generateSuggestedAnswer } = require('../services/claude');
const { analyzeCallNotesForFAQs } = require('../services/callNotesAnalyzer');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '../../data/faqs.json');

// Helper to read FAQs data
function readFAQs() {
  if (!fs.existsSync(DATA_FILE)) {
    return { metadata: { topics: [] }, faqs: [] };
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

// Helper to write FAQs data
function writeFAQs(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// GET /api/faqs - List all FAQs
router.get('/', (req, res) => {
  try {
    const data = readFAQs();
    const { status, topic, page = 1, limit = 50 } = req.query;

    let faqs = data.faqs;

    // Filter by status if provided
    if (status) {
      if (status === 'pending') {
        faqs = faqs.filter(f => !f.userDecision);
      } else {
        faqs = faqs.filter(f => f.userDecision === status);
      }
    }

    // Filter by topic if provided
    if (topic) {
      faqs = faqs.filter(f => f.topic.toLowerCase().includes(topic.toLowerCase()));
    }

    // Sort: FAQs needing attention first, then by ID descending (newest first)
    faqs.sort((a, b) => {
      const aNeedsAttention = a.isNew || a.fromCallNotes || (a.recommendation && a.recommendation.includes('NEEDS ATTENTION'));
      const bNeedsAttention = b.isNew || b.fromCallNotes || (b.recommendation && b.recommendation.includes('NEEDS ATTENTION'));

      if (aNeedsAttention && !bNeedsAttention) return -1;
      if (!aNeedsAttention && bNeedsAttention) return 1;

      // Within same priority, sort by ID descending (newest first)
      return b.id - a.id;
    });

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedFAQs = faqs.slice(startIndex, endIndex);

    res.json({
      metadata: data.metadata,
      total: faqs.length,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(faqs.length / limit),
      faqs: paginatedFAQs
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/faqs/topics - Get list of topics
router.get('/topics', (req, res) => {
  try {
    const data = readFAQs();
    const topics = data.metadata.topics || [...new Set(data.faqs.map(f => f.topic))];
    res.json({ topics });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/faqs/stats - Get FAQ statistics
router.get('/stats/summary', (req, res) => {
  try {
    const data = readFAQs();
    const faqs = data.faqs;

    const topics = [...new Set(faqs.map(f => f.topic))];
    const byTopic = {};
    topics.forEach(topic => {
      byTopic[topic] = {
        total: faqs.filter(f => f.topic === topic).length,
        reviewed: faqs.filter(f => f.topic === topic && f.userDecision).length
      };
    });

    const stats = {
      total: faqs.length,
      reviewed: faqs.filter(f => f.userDecision).length,
      pending: faqs.filter(f => !f.userDecision).length,
      byDecision: {
        keep: faqs.filter(f => f.userDecision === 'keep').length,
        delete: faqs.filter(f => f.userDecision === 'delete').length,
        modify: faqs.filter(f => f.userDecision === 'modify').length
      },
      byTopic
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faqs/analyze-call-notes - Analyze investor call notes and create new FAQs
router.post('/analyze-call-notes', async (req, res) => {
  try {
    const analysis = await analyzeCallNotesForFAQs();

    if (analysis.error) {
      return res.status(500).json({ error: analysis.error });
    }

    if (analysis.faqs.length === 0) {
      return res.json({
        message: 'No new FAQs needed based on call notes',
        notesAnalyzed: analysis.notesAnalyzed,
        created: 0
      });
    }

    // Create each suggested FAQ
    const data = readFAQs();
    const createdFAQs = [];
    const maxId = data.faqs.reduce((max, f) => Math.max(max, f.id), 0);

    for (let i = 0; i < analysis.faqs.length; i++) {
      const suggested = analysis.faqs[i];

      const newFAQ = {
        id: maxId + 1 + i,
        topic: suggested.topic,
        question: suggested.question,
        answerPoints: '',
        status: 'pending',
        recommendation: `NEEDS ATTENTION: ${suggested.reason}`,
        userDecision: null,
        userNotes: `FROM INVESTOR CALL: ${suggested.source}`,
        modifiedAnswer: null,
        createdAt: new Date().toISOString(),
        isNew: true,
        fromCallNotes: true
      };

      data.faqs.push(newFAQ);
      createdFAQs.push(newFAQ);

      // Update topics list if new topic
      if (!data.metadata.topics.includes(suggested.topic)) {
        data.metadata.topics.push(suggested.topic);
      }
    }

    data.metadata.totalFAQs = data.faqs.length;
    writeFAQs(data);

    res.json({
      message: `Created ${createdFAQs.length} new FAQs from call notes`,
      notesAnalyzed: analysis.notesAnalyzed,
      created: createdFAQs.length,
      faqs: createdFAQs
    });
  } catch (error) {
    console.error('Error analyzing call notes:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faqs/:id/suggest - Generate AI suggestion for FAQ
router.post('/:id/suggest', async (req, res) => {
  try {
    const data = readFAQs();
    const faq = data.faqs.find(f => f.id === parseInt(req.params.id));

    if (!faq) {
      return res.status(404).json({ error: 'FAQ not found' });
    }

    const suggestedAnswer = await generateSuggestedAnswer(faq.question, faq.answerPoints);

    // Save the suggestion
    const faqIndex = data.faqs.findIndex(f => f.id === parseInt(req.params.id));
    data.faqs[faqIndex].suggestedAnswer = suggestedAnswer;
    data.faqs[faqIndex].suggestionGeneratedAt = new Date().toISOString();
    writeFAQs(data);

    res.json({
      message: 'Suggestion generated',
      suggestedAnswer,
      faq: data.faqs[faqIndex]
    });
  } catch (error) {
    console.error('Error generating suggestion:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faqs/generate-all-suggestions - Generate suggestions for all FAQs
router.post('/generate-all-suggestions', async (req, res) => {
  try {
    const data = readFAQs();
    const results = { success: 0, failed: 0, errors: [] };

    for (const faq of data.faqs) {
      try {
        const suggestedAnswer = await generateSuggestedAnswer(faq.question, faq.answerPoints);
        const faqIndex = data.faqs.findIndex(f => f.id === faq.id);
        data.faqs[faqIndex].suggestedAnswer = suggestedAnswer;
        data.faqs[faqIndex].suggestionGeneratedAt = new Date().toISOString();
        results.success++;
      } catch (err) {
        results.failed++;
        results.errors.push({ id: faq.id, error: err.message });
      }
    }

    writeFAQs(data);

    res.json({
      message: 'Suggestions generated',
      ...results
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faqs/new - Create new FAQ (must be before /:id routes)
router.post('/new', (req, res) => {
  try {
    const data = readFAQs();
    const { topic, question, answerPoints } = req.body;

    if (!topic || !question) {
      return res.status(400).json({ error: 'Topic and question are required' });
    }

    // Generate new ID
    const maxId = data.faqs.reduce((max, f) => Math.max(max, f.id), 0);

    const newFAQ = {
      id: maxId + 1,
      topic,
      question,
      answerPoints: answerPoints || '',
      status: 'pending',
      recommendation: null,
      userDecision: null,
      userNotes: '',
      modifiedAnswer: null,
      createdAt: new Date().toISOString(),
      isNew: true
    };

    data.faqs.push(newFAQ);

    // Update topics list if new topic
    if (!data.metadata.topics.includes(topic)) {
      data.metadata.topics.push(topic);
    }

    data.metadata.totalFAQs = data.faqs.length;

    writeFAQs(data);

    res.status(201).json({
      message: 'FAQ created successfully',
      faq: newFAQ
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/faqs/:id - Get single FAQ
router.get('/:id', (req, res) => {
  try {
    const data = readFAQs();
    const faq = data.faqs.find(f => f.id === parseInt(req.params.id));

    if (!faq) {
      return res.status(404).json({ error: 'FAQ not found' });
    }

    res.json(faq);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faqs/:id - Update FAQ decision
router.post('/:id', (req, res) => {
  try {
    const data = readFAQs();
    const faqIndex = data.faqs.findIndex(f => f.id === parseInt(req.params.id));

    if (faqIndex === -1) {
      return res.status(404).json({ error: 'FAQ not found' });
    }

    const { userDecision, userNotes, modifiedAnswer, recommendation, question } = req.body;

    // Validate decision
    if (userDecision && !['keep', 'delete', 'modify'].includes(userDecision)) {
      return res.status(400).json({ error: 'Invalid decision. Must be: keep, delete, or modify' });
    }

    // Update FAQ
    if (userDecision !== undefined) {
      data.faqs[faqIndex].userDecision = userDecision;
      data.faqs[faqIndex].status = userDecision ? 'reviewed' : 'pending';
    }
    if (userNotes !== undefined) {
      data.faqs[faqIndex].userNotes = userNotes;
    }
    if (modifiedAnswer !== undefined) {
      data.faqs[faqIndex].modifiedAnswer = modifiedAnswer;
    }
    if (recommendation !== undefined) {
      data.faqs[faqIndex].recommendation = recommendation;
    }
    if (question !== undefined) {
      data.faqs[faqIndex].question = question;
    }

    data.faqs[faqIndex].updatedAt = new Date().toISOString();

    writeFAQs(data);

    res.json({
      message: 'FAQ updated successfully',
      faq: data.faqs[faqIndex]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/faqs/:id - Delete FAQ
router.delete('/:id', (req, res) => {
  try {
    const data = readFAQs();
    const faqIndex = data.faqs.findIndex(f => f.id === parseInt(req.params.id));

    if (faqIndex === -1) {
      return res.status(404).json({ error: 'FAQ not found' });
    }

    const deletedFAQ = data.faqs.splice(faqIndex, 1)[0];
    data.metadata.totalFAQs = data.faqs.length;

    writeFAQs(data);

    res.json({
      message: 'FAQ deleted successfully',
      faq: deletedFAQ
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
