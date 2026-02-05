import { getFaqs, setFaqs } from '../_db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { id } = req.query;
  const faqId = parseInt(id);

  try {
    const data = await getFaqs();

    if (req.method === 'GET') {
      const faq = data.faqs.find(f => f.id === faqId);
      if (!faq) {
        return res.status(404).json({ error: 'FAQ not found' });
      }
      return res.status(200).json(faq);
    }

    if (req.method === 'POST') {
      const faqIndex = data.faqs.findIndex(f => f.id === faqId);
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

      await setFaqs(data);

      return res.status(200).json({
        message: 'FAQ updated successfully',
        faq: data.faqs[faqIndex]
      });
    }

    if (req.method === 'DELETE') {
      const faqIndex = data.faqs.findIndex(f => f.id === faqId);
      if (faqIndex === -1) {
        return res.status(404).json({ error: 'FAQ not found' });
      }

      const deletedFAQ = data.faqs.splice(faqIndex, 1)[0];
      data.metadata.totalFAQs = data.faqs.length;

      await setFaqs(data);

      return res.status(200).json({
        message: 'FAQ deleted successfully',
        faq: deletedFAQ
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
