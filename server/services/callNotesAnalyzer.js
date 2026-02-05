const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

const CALL_NOTES_DIR = path.join(__dirname, '../../investorcallnotes');
const VISION_FILE = path.join(__dirname, '../../data/vision-summary.json');
const FAQS_FILE = path.join(__dirname, '../../data/faqs.json');
const SCANNED_FILE = path.join(__dirname, '../../data/scanned-call-notes.json');
const COMPANY_MATERIALS_DIR = path.join(__dirname, '../../docs/Company VIsion and Background Materials');

function getScannedFiles() {
  if (!fs.existsSync(SCANNED_FILE)) {
    return { scannedFiles: [], lastScan: null };
  }
  return JSON.parse(fs.readFileSync(SCANNED_FILE, 'utf8'));
}

function markFilesAsScanned(filenames) {
  const data = getScannedFiles();
  filenames.forEach(f => {
    if (!data.scannedFiles.includes(f)) {
      data.scannedFiles.push(f);
    }
  });
  data.lastScan = new Date().toISOString();
  fs.writeFileSync(SCANNED_FILE, JSON.stringify(data, null, 2));
}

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

function getExistingFAQs() {
  if (!fs.existsSync(FAQS_FILE)) {
    return [];
  }
  const data = JSON.parse(fs.readFileSync(FAQS_FILE, 'utf8'));
  return data.faqs.map(f => f.question);
}

function getCallNotes(onlyNew = false) {
  if (!fs.existsSync(CALL_NOTES_DIR)) {
    return [];
  }

  const scannedData = getScannedFiles();
  let files = fs.readdirSync(CALL_NOTES_DIR).filter(f => f.endsWith('.md'));

  if (onlyNew) {
    files = files.filter(f => !scannedData.scannedFiles.includes(f));
  }

  return files.map(file => {
    const content = fs.readFileSync(path.join(CALL_NOTES_DIR, file), 'utf8');
    return {
      filename: file,
      content
    };
  });
}

async function analyzeCallNotesForFAQs() {
  const callNotes = getCallNotes(true); // Only get new/unscanned files
  const existingFAQs = getExistingFAQs();
  const visionContext = getVisionContext();

  if (callNotes.length === 0) {
    return { faqs: [], message: 'No new call notes to scan', notesAnalyzed: 0 };
  }

  const allNotes = callNotes.map(n => `## ${n.filename}\n${n.content}`).join('\n\n---\n\n');
  const existingFAQsList = existingFAQs.join('\n- ');

  const anthropic = getClient();

  const prompt = `You are analyzing investor call notes to identify FAQ gaps for Gather, a consumer wireless company.

Here is our Company Vision document:
<vision>
${visionContext.substring(0, 15000)}
</vision>

Here are our existing FAQs:
<existing_faqs>
- ${existingFAQsList}
</existing_faqs>

Here are the investor call notes to analyze:
<call_notes>
${allNotes}
</call_notes>

Based on the call notes, identify questions or topics that investors asked about or showed concern with that are NOT already covered by existing FAQs. Focus on:
1. Questions the investor explicitly asked
2. Areas where messaging was unclear or could be improved
3. Topics that need better talking points
4. Gaps in our current FAQ coverage

For each new FAQ needed, provide:
- A clear question (as an investor would ask it)
- The topic/category
- The source (which call notes file it came from)
- Why this FAQ is needed (brief explanation)

Return your response as a JSON array with this structure:
[
  {
    "question": "The investor question",
    "topic": "Topic category",
    "source": "Filename.md",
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

  try {
    const jsonText = response.content[0].text.trim();
    const suggestedFAQs = JSON.parse(jsonText);

    // Mark these files as scanned
    markFilesAsScanned(callNotes.map(n => n.filename));

    return { faqs: suggestedFAQs, notesAnalyzed: callNotes.length };
  } catch (err) {
    console.error('Failed to parse AI response:', err);
    return { faqs: [], error: 'Failed to parse AI response' };
  }
}

module.exports = {
  analyzeCallNotesForFAQs,
  getCallNotes
};
