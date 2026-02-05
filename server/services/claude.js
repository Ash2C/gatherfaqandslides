const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

const VISION_FILE = path.join(__dirname, '../../data/vision-summary.json');
const COMPANY_MATERIALS_DIR = path.join(__dirname, '../../docs/Company VIsion and Background Materials');

let client = null;

function getClient() {
  if (!client) {
    client = new Anthropic();
  }
  return client;
}

function getVisionContext() {
  let content = '';

  // Load extracted vision summary
  if (fs.existsSync(VISION_FILE)) {
    const data = JSON.parse(fs.readFileSync(VISION_FILE, 'utf8'));
    content += data.fullText || '';
  }

  // Also load any .txt or .md files from Company Materials folder
  if (fs.existsSync(COMPANY_MATERIALS_DIR)) {
    const files = fs.readdirSync(COMPANY_MATERIALS_DIR);
    for (const file of files) {
      if (file.endsWith('.txt') || file.endsWith('.md')) {
        const filePath = path.join(COMPANY_MATERIALS_DIR, file);
        const fileContent = fs.readFileSync(filePath, 'utf8');
        content += `\n\n--- ${file} ---\n${fileContent}`;
      }
    }
  }

  return content;
}

async function generateSuggestedAnswer(question, currentAnswer) {
  const visionContext = getVisionContext();

  if (!visionContext) {
    throw new Error('Vision document not found');
  }

  const anthropic = getClient();

  const prompt = `You are helping update investor FAQ answers for Gather, a consumer wireless company.

Here is our latest Company Vision document:
<vision>
${visionContext}
</vision>

Based on this vision document, suggest an improved answer for the following FAQ.

Question: ${question}

${currentAnswer ? `Current Answer: ${currentAnswer}` : 'There is no current answer yet.'}

Provide a concise, investor-appropriate answer that:
1. Aligns with the company vision and messaging
2. Uses specific facts and figures from the vision document where relevant
3. Is professional and confident in tone
4. Is 2-4 sentences unless more detail is truly needed

Reply with ONLY the suggested answer text, no preamble or explanation.`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }]
  });

  return response.content[0].text.trim();
}

module.exports = {
  generateSuggestedAnswer
};
