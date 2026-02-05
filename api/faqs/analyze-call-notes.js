import Anthropic from '@anthropic-ai/sdk';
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
    const { callNotes } = req.body;

    if (!callNotes || callNotes.trim().length === 0) {
      return res.status(400).json({
        error: 'No call notes provided. Please paste your investor call notes in the text area.'
      });
    }

    // Get existing FAQs
    const data = await getFaqs();
    const existingFAQs = data.faqs.map(f => f.question);
    const existingFAQsList = existingFAQs.join('\n- ');

    // Analyze with Claude
    const anthropic = new Anthropic();

    const prompt = `You are analyzing investor call notes to identify FAQ gaps for Gather, an AI-native wireless company.

Here are the existing FAQs:
<existing_faqs>
- ${existingFAQsList}
</existing_faqs>

Here are the investor call notes to analyze:
<call_notes>
${callNotes}
</call_notes>

Based on the call notes, identify questions or topics that investors asked about or showed concern with that are NOT already covered by existing FAQs. Focus on:
1. Questions the investor explicitly asked
2. Areas where messaging was unclear or could be improved
3. Topics that need better talking points
4. Gaps in our current FAQ coverage

For each new FAQ needed, provide:
- A clear question (as an investor would ask it)
- The topic/category
- Why this FAQ is needed (brief explanation)

Return your response as a JSON array with this structure:
[
  {
    "question": "The investor question",
    "topic": "Topic category",
    "reason": "Why this FAQ is needed"
  }
]

Only include FAQs that are NOT already covered by existing questions. If no new FAQs are needed, return an empty array [].

Return ONLY the JSON array, no other text.`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }]
    });

    const jsonText = response.content[0].text.trim();
    let suggestedFAQs;

    try {
      suggestedFAQs = JSON.parse(jsonText);
    } catch (parseErr) {
      console.error('Failed to parse AI response:', jsonText);
      return res.status(500).json({ error: 'Failed to parse AI response' });
    }

    if (suggestedFAQs.length === 0) {
      return res.status(200).json({
        message: 'No new FAQs needed based on call notes',
        created: 0,
        faqs: []
      });
    }

    // Create each suggested FAQ
    const createdFAQs = [];
    const maxId = data.faqs.reduce((max, f) => Math.max(max, f.id), 0);

    for (let i = 0; i < suggestedFAQs.length; i++) {
      const suggested = suggestedFAQs[i];

      const newFAQ = {
        id: maxId + 1 + i,
        topic: suggested.topic,
        question: suggested.question,
        answerPoints: '',
        status: 'pending',
        recommendation: `NEEDS ATTENTION: ${suggested.reason}`,
        userDecision: null,
        userNotes: 'FROM INVESTOR CALL NOTES',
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
    await setFaqs(data);

    return res.status(200).json({
      message: `Created ${createdFAQs.length} new FAQs from call notes`,
      created: createdFAQs.length,
      faqs: createdFAQs
    });
  } catch (error) {
    console.error('Error analyzing call notes:', error);
    return res.status(500).json({ error: error.message });
  }
}
