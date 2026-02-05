const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const DOCS_DIR = path.join(__dirname, '../../docs');
const DATA_DIR = path.join(__dirname, '../../data');
const FAQ_FILE = path.join(DOCS_DIR, 'Investor FAQ (Oct 2025).xlsx');
const OUTPUT_FILE = path.join(DATA_DIR, 'faqs.json');

function extractFAQs() {
  console.log('Starting FAQ extraction...');
  console.log('Reading file:', FAQ_FILE);

  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Read the Excel file
  const workbook = XLSX.readFile(FAQ_FILE);

  console.log('Sheet names:', workbook.SheetNames);

  const faqs = [];
  let id = 1;

  // Process each sheet
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    console.log(`Processing sheet: ${sheetName}, rows: ${data.length}`);

    // Find header row (typically first row with content)
    let headerRow = 0;
    for (let i = 0; i < Math.min(5, data.length); i++) {
      if (data[i] && data[i].some(cell =>
        cell && (
          cell.toString().toLowerCase().includes('question') ||
          cell.toString().toLowerCase().includes('topic') ||
          cell.toString().toLowerCase().includes('answer')
        )
      )) {
        headerRow = i;
        break;
      }
    }

    const headers = data[headerRow] || [];
    console.log('Headers found:', headers);

    // Find column indices
    let topicCol = -1, questionCol = -1, answerCol = -1;

    headers.forEach((header, idx) => {
      const h = header.toString().toLowerCase();
      if (h.includes('topic') || h.includes('category')) topicCol = idx;
      if (h.includes('question')) questionCol = idx;
      if (h.includes('answer') || h.includes('point') || h.includes('response')) answerCol = idx;
    });

    // If no headers found, assume first three columns
    if (questionCol === -1) {
      topicCol = 0;
      questionCol = 1;
      answerCol = 2;
    }

    console.log(`Column mapping - Topic: ${topicCol}, Question: ${questionCol}, Answer: ${answerCol}`);

    // Process data rows
    for (let i = headerRow + 1; i < data.length; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;

      const question = row[questionCol] ? row[questionCol].toString().trim() : '';
      if (!question) continue;

      const topic = row[topicCol] ? row[topicCol].toString().trim() : sheetName;
      const answerPoints = row[answerCol] ? row[answerCol].toString().trim() : '';

      faqs.push({
        id: id++,
        topic: topic || 'General',
        question: question,
        answerPoints: answerPoints,
        status: 'pending',
        recommendation: null,
        userDecision: null,
        userNotes: '',
        modifiedAnswer: null
      });
    }
  }

  console.log(`Total FAQs extracted: ${faqs.length}`);

  // Get unique topics
  const topics = [...new Set(faqs.map(f => f.topic))];
  console.log('Topics found:', topics);

  const output = {
    metadata: {
      sourceFile: 'Investor FAQ (Oct 2025).xlsx',
      extractedAt: new Date().toISOString(),
      totalFAQs: faqs.length,
      topics: topics
    },
    faqs: faqs
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log('FAQs saved to:', OUTPUT_FILE);

  return output;
}

// Run extraction
try {
  extractFAQs();
} catch (error) {
  console.error('Error extracting FAQs:', error);
  process.exit(1);
}
