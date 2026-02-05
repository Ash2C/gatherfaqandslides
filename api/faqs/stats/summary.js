import { getFaqs } from '../../_db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const data = await getFaqs();
    const faqs = data.faqs || [];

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

    return res.status(200).json(stats);
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
