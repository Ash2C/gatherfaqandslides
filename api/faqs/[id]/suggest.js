import Anthropic from '@anthropic-ai/sdk';
import { getFaqs, setFaqs } from '../../_db.js';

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

  const { id } = req.query;
  const faqId = parseInt(id);

  try {
    const data = await getFaqs();
    const faq = data.faqs.find(f => f.id === faqId);

    if (!faq) {
      return res.status(404).json({ error: 'FAQ not found' });
    }

    // Generate suggestion using Claude
    const anthropic = new Anthropic();

    const prompt = `You are helping prepare investor FAQ responses for Gather, an AI-native wireless company.

Question: ${faq.question}

Current answer points (if any): ${faq.answerPoints || 'None provided'}

Please write a clear, professional response to this investor FAQ. The response should:
1. Be concise but comprehensive (2-4 sentences or bullet points)
2. Address the investor's likely underlying concerns
3. Highlight Gather's competitive advantages where relevant
4. Be factual and avoid overpromising

Provide just the answer text, no preamble.`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      messages: [{ role: 'user', content: prompt }]
    });

    const suggestedAnswer = response.content[0].text;

    // Save the suggestion
    const faqIndex = data.faqs.findIndex(f => f.id === faqId);
    data.faqs[faqIndex].suggestedAnswer = suggestedAnswer;
    data.faqs[faqIndex].suggestionGeneratedAt = new Date().toISOString();
    await setFaqs(data);

    return res.status(200).json({
      message: 'Suggestion generated',
      suggestedAnswer,
      faq: data.faqs[faqIndex]
    });
  } catch (error) {
    console.error('Error generating suggestion:', error);
    return res.status(500).json({ error: error.message });
  }
}
