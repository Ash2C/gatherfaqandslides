const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const DOCS_DIR = path.join(__dirname, '../../docs');
const COMPANY_MATERIALS_DIR = path.join(DOCS_DIR, 'Company VIsion and Background Materials');
const DATA_DIR = path.join(__dirname, '../../data');
const VISION_FILE = path.join(COMPANY_MATERIALS_DIR, 'Latest Gather Company Vision 4Feb2026.pdf');
const OUTPUT_FILE = path.join(DATA_DIR, 'vision-summary.json');

async function parseVision() {
  console.log('Starting Company Vision extraction...');
  console.log('Reading file:', VISION_FILE);

  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const dataBuffer = fs.readFileSync(VISION_FILE);
  const pdfData = await pdfParse(dataBuffer);

  console.log('PDF Info - Pages:', pdfData.numpages);

  const text = pdfData.text;

  // Extract key themes and messaging points
  const keyThemes = extractKeyThemes(text);
  const messagingPoints = extractMessagingPoints(text);
  const sections = extractSections(text);

  const output = {
    metadata: {
      sourceFile: 'Latest Gather Company Vision 4Feb2026.pdf',
      extractedAt: new Date().toISOString(),
      totalPages: pdfData.numpages
    },
    fullText: text,
    keyThemes: keyThemes,
    messagingPoints: messagingPoints,
    sections: sections
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log('Vision summary saved to:', OUTPUT_FILE);
  console.log('Key themes extracted:', keyThemes.length);
  console.log('Messaging points extracted:', messagingPoints.length);

  return output;
}

function extractKeyThemes(text) {
  const themes = [];
  const lines = text.split('\n').filter(l => l.trim());

  // Look for capitalized headers or bullet points
  const themePatterns = [
    /^[A-Z][A-Z\s]+$/,  // All caps lines
    /^\d+\.\s+(.+)$/,   // Numbered items
    /^[-•]\s+(.+)$/,    // Bullet points
    /^[A-Z][a-z]+\s[A-Z][a-z]+/  // Title case phrases
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 5 && trimmed.length < 100) {
      for (const pattern of themePatterns) {
        if (pattern.test(trimmed)) {
          themes.push(trimmed.replace(/^[\d\.\-•]\s*/, '').trim());
          break;
        }
      }
    }
  }

  // Deduplicate and limit
  return [...new Set(themes)].slice(0, 30);
}

function extractMessagingPoints(text) {
  const points = [];
  const lines = text.split('\n').filter(l => l.trim());

  // Look for key value propositions and messaging
  const keywords = [
    'vision', 'mission', 'value', 'opportunity', 'market',
    'growth', 'revenue', 'customer', 'platform', 'technology',
    'competitive', 'advantage', 'unique', 'differentiation',
    'strategy', 'goal', 'objective', 'impact', 'solution'
  ];

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (keywords.some(kw => lower.includes(kw))) {
      const trimmed = line.trim();
      if (trimmed.length > 20 && trimmed.length < 500) {
        points.push(trimmed);
      }
    }
  }

  return [...new Set(points)].slice(0, 50);
}

function extractSections(text) {
  const sections = [];
  const lines = text.split('\n');
  let currentSection = { title: 'Introduction', content: [] };

  for (const line of lines) {
    const trimmed = line.trim();

    // Check if this is a section header (all caps or numbered)
    if (trimmed.length > 3 && trimmed.length < 60) {
      if (/^[A-Z][A-Z\s]{3,}$/.test(trimmed) || /^\d+\.\s+[A-Z]/.test(trimmed)) {
        if (currentSection.content.length > 0) {
          currentSection.content = currentSection.content.join('\n').trim();
          sections.push(currentSection);
        }
        currentSection = { title: trimmed, content: [] };
        continue;
      }
    }

    if (trimmed) {
      currentSection.content.push(trimmed);
    }
  }

  // Add last section
  if (currentSection.content.length > 0) {
    currentSection.content = currentSection.content.join('\n').trim();
    sections.push(currentSection);
  }

  return sections;
}

// Run extraction
parseVision().catch(error => {
  console.error('Error parsing vision document:', error);
  process.exit(1);
});
