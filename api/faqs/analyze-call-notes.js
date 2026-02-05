import Anthropic from '@anthropic-ai/sdk';
import { google } from 'googleapis';
import { getFaqs, setFaqs, getScannedFiles, setScannedFiles } from '../_db.js';

const FOLDER_ID = '1zA21iYYsqfOCfoB7025DLLwJN9UNWe9j';

// Initialize Google Drive client
function getDriveClient() {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}');

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive.readonly']
  });

  return google.drive({ version: 'v3', auth });
}

// Get file content from Google Drive
async function getFileContent(drive, fileId, mimeType) {
  if (mimeType === 'application/vnd.google-apps.document') {
    // Export Google Doc as plain text
    const res = await drive.files.export({
      fileId,
      mimeType: 'text/plain'
    });
    return res.data;
  } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    // Export Word doc (.docx) as plain text via Google Drive conversion
    const res = await drive.files.export({
      fileId,
      mimeType: 'text/plain'
    });
    return res.data;
  } else {
    // Download regular file (txt, md, etc.)
    const res = await drive.files.get({
      fileId,
      alt: 'media'
    });
    return res.data;
  }
}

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
    // Check if Google credentials are configured
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
      return res.status(500).json({
        error: 'Google Drive not configured. Please add GOOGLE_SERVICE_ACCOUNT_KEY to environment variables.'
      });
    }

    const drive = getDriveClient();

    // List files in the investorcallnotes folder
    const listRes = await drive.files.list({
      q: `'${FOLDER_ID}' in parents and trashed = false`,
      fields: 'files(id, name, mimeType, createdTime)',
      orderBy: 'createdTime desc'
    });

    const files = listRes.data.files || [];

    if (files.length === 0) {
      return res.status(200).json({
        message: 'No files found in investorcallnotes folder',
        scanned: 0,
        created: 0,
        faqs: []
      });
    }

    // Get list of already scanned files
    const scannedData = await getScannedFiles();
    const scannedFileIds = new Set(scannedData.scannedFiles || []);

    // Find unscanned files
    const unscannedFiles = files.filter(f => !scannedFileIds.has(f.id));

    if (unscannedFiles.length === 0) {
      return res.status(200).json({
        message: 'All files have already been scanned',
        scanned: 0,
        created: 0,
        faqs: []
      });
    }

    // Get existing FAQs
    const data = await getFaqs();
    const existingFAQs = data.faqs.map(f => f.question);
    const existingFAQsList = existingFAQs.join('\n- ');

    const anthropic = new Anthropic();
    let totalCreated = 0;
    const allCreatedFAQs = [];
    const newlyScannedFiles = [];

    // Process each unscanned file
    for (const file of unscannedFiles) {
      try {
        const callNotes = await getFileContent(drive, file.id, file.mimeType);

        if (!callNotes || callNotes.trim().length === 0) {
          newlyScannedFiles.push(file.id);
          continue;
        }

        // Analyze with Claude
        const prompt = `You are extracting FAQ questions from a document for Gather, an AI-native wireless company.

Here are the existing FAQs (to avoid duplicates):
<existing_faqs>
- ${existingFAQsList}
</existing_faqs>

Here is the document to analyze:
<document>
${callNotes}
</document>

Your task is to extract ALL questions from this document that should become FAQs.

IMPORTANT RULES:
1. If the document contains DIRECT QUESTIONS (lines ending with "?" or clearly phrased as questions), extract EACH ONE as a separate FAQ
2. If the document contains call notes or meeting notes, identify questions that investors asked or topics of concern
3. Do NOT skip questions just because they seem similar - include all distinct questions
4. Do NOT merge multiple questions into one - keep them separate
5. Only skip questions that are EXACTLY the same as existing FAQs

For each question found, provide:
- The exact question text (preserve the original wording, ensure it ends with ?)
- A topic/category
- Brief reason (e.g., "Direct question from document" or "Investor concern")

Return your response as a JSON array with this structure:
[
  {
    "question": "The exact question text?",
    "topic": "Topic category",
    "reason": "Why this FAQ is needed"
  }
]

If no new questions are found, return an empty array [].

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
          console.error('Failed to parse AI response for file:', file.name, jsonText);
          newlyScannedFiles.push(file.id);
          continue;
        }

        if (suggestedFAQs.length > 0) {
          const maxId = data.faqs.reduce((max, f) => Math.max(max, f.id), 0);

          for (let i = 0; i < suggestedFAQs.length; i++) {
            const suggested = suggestedFAQs[i];

            const newFAQ = {
              id: maxId + 1 + totalCreated + i,
              topic: suggested.topic,
              question: suggested.question,
              answerPoints: '',
              status: 'pending',
              recommendation: `NEEDS ATTENTION: ${suggested.reason}`,
              userDecision: null,
              userNotes: `FROM CALL NOTES: ${file.name}`,
              modifiedAnswer: null,
              createdAt: new Date().toISOString(),
              isNew: true,
              fromCallNotes: true,
              sourceFile: file.name
            };

            data.faqs.push(newFAQ);
            allCreatedFAQs.push(newFAQ);

            if (!data.metadata.topics.includes(suggested.topic)) {
              data.metadata.topics.push(suggested.topic);
            }
          }

          totalCreated += suggestedFAQs.length;
        }

        newlyScannedFiles.push(file.id);
      } catch (fileErr) {
        console.error('Error processing file:', file.name, fileErr);
        // Still mark as scanned to avoid infinite retry
        newlyScannedFiles.push(file.id);
      }
    }

    // Save FAQs if any were created
    if (totalCreated > 0) {
      data.metadata.totalFAQs = data.faqs.length;
      await setFaqs(data);
    }

    // Update scanned files list
    scannedData.scannedFiles = [...(scannedData.scannedFiles || []), ...newlyScannedFiles];
    scannedData.lastScan = new Date().toISOString();
    await setScannedFiles(scannedData);

    return res.status(200).json({
      message: `Scanned ${newlyScannedFiles.length} file(s). Created ${totalCreated} new FAQ(s).`,
      scanned: newlyScannedFiles.length,
      created: totalCreated,
      faqs: allCreatedFAQs
    });
  } catch (error) {
    console.error('Error analyzing call notes:', error);
    return res.status(500).json({ error: error.message });
  }
}
