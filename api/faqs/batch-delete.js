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
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No FAQ IDs provided' });
    }

    const data = await getFaqs();
    const idsToDelete = new Set(ids);
    const originalCount = data.faqs.length;

    // Filter out the FAQs to delete
    data.faqs = data.faqs.filter(faq => !idsToDelete.has(faq.id));

    const deletedCount = originalCount - data.faqs.length;
    data.metadata.totalFAQs = data.faqs.length;

    await setFaqs(data);

    return res.status(200).json({
      message: `Deleted ${deletedCount} FAQ(s)`,
      deleted: deletedCount
    });
  } catch (error) {
    console.error('Error batch deleting FAQs:', error);
    return res.status(500).json({ error: error.message });
  }
}
