import { getFaqs, setFaqs } from '../_db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const data = await getFaqs();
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

    await setFaqs(data);

    return res.status(201).json({
      message: 'FAQ created successfully',
      faq: newFAQ
    });
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
