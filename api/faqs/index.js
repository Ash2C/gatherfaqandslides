import { getFaqs, setFaqs } from '../_db.js';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const data = await getFaqs();
      const { status, topic, page = 1, limit = 50 } = req.query;

      let faqs = data.faqs || [];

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

      // Sort: FAQs needing attention first, then by ID descending
      faqs.sort((a, b) => {
        const aNeedsAttention = a.isNew || a.fromCallNotes || (a.recommendation && a.recommendation.includes('NEEDS ATTENTION'));
        const bNeedsAttention = b.isNew || b.fromCallNotes || (b.recommendation && b.recommendation.includes('NEEDS ATTENTION'));

        if (aNeedsAttention && !bNeedsAttention) return -1;
        if (!aNeedsAttention && bNeedsAttention) return 1;

        return b.id - a.id;
      });

      // Pagination
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + parseInt(limit);
      const paginatedFAQs = faqs.slice(startIndex, endIndex);

      return res.status(200).json({
        metadata: data.metadata,
        total: faqs.length,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(faqs.length / limit),
        faqs: paginatedFAQs
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
