const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const DOCS_DIR = path.join(__dirname, '../../docs');
const DATA_DIR = path.join(__dirname, '../../data');
const PUBLIC_SLIDES_DIR = path.join(__dirname, '../../public/slides');
const SLIDES_FILE = path.join(DOCS_DIR, 'INTERNAL Copy - Old Nov2026 Gather Deck Slides.pdf');
const OUTPUT_FILE = path.join(DATA_DIR, 'slides.json');

async function extractSlides() {
  console.log('Starting Slide extraction...');
  console.log('Reading file:', SLIDES_FILE);

  // Ensure directories exist
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PUBLIC_SLIDES_DIR)) {
    fs.mkdirSync(PUBLIC_SLIDES_DIR, { recursive: true });
  }

  const dataBuffer = fs.readFileSync(SLIDES_FILE);
  const pdfData = await pdfParse(dataBuffer);

  console.log('PDF Info - Pages:', pdfData.numpages);

  // Split text by pages (approximate - pdf-parse doesn't give clean page breaks)
  const fullText = pdfData.text;
  const pageTexts = splitTextByPages(fullText, pdfData.numpages);

  const slides = [];

  for (let i = 0; i < pdfData.numpages; i++) {
    const slideNum = i + 1;
    const paddedNum = slideNum.toString().padStart(3, '0');

    slides.push({
      id: slideNum,
      pageNumber: slideNum,
      thumbnail: `/slides/slide-${paddedNum}.png`,
      extractedText: pageTexts[i] || `[Slide ${slideNum} - Text extraction pending]`,
      status: 'pending',
      recommendation: null,
      userDecision: null,
      userNotes: ''
    });

    console.log(`Processed slide ${slideNum}/${pdfData.numpages}`);
  }

  // Try to generate thumbnails using pdf2pic
  try {
    await generateThumbnails(SLIDES_FILE, PUBLIC_SLIDES_DIR, pdfData.numpages);
  } catch (error) {
    console.warn('Could not generate thumbnails:', error.message);
    console.log('Thumbnails will need to be generated manually or placeholder images used.');

    // Create placeholder info file
    const placeholderInfo = {
      message: 'Thumbnail generation requires GraphicsMagick or ImageMagick',
      instruction: 'Install GraphicsMagick (gm) and run: npm run extract:slides again',
      totalSlides: pdfData.numpages
    };
    fs.writeFileSync(
      path.join(PUBLIC_SLIDES_DIR, 'README.json'),
      JSON.stringify(placeholderInfo, null, 2)
    );
  }

  const output = {
    metadata: {
      sourceFile: 'INTERNAL Copy - Old Nov2026 Gather Deck Slides.pdf',
      extractedAt: new Date().toISOString(),
      totalSlides: pdfData.numpages
    },
    slides: slides
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log('Slides data saved to:', OUTPUT_FILE);
  console.log(`Total slides extracted: ${slides.length}`);

  return output;
}

function splitTextByPages(text, numPages) {
  // Try to split by form feed characters or estimate page boundaries
  const formFeedSplit = text.split('\f');

  if (formFeedSplit.length >= numPages) {
    return formFeedSplit.slice(0, numPages).map(t => t.trim());
  }

  // Fallback: split by approximate character count
  const avgCharsPerPage = Math.ceil(text.length / numPages);
  const pages = [];

  for (let i = 0; i < numPages; i++) {
    const start = i * avgCharsPerPage;
    const end = Math.min((i + 1) * avgCharsPerPage, text.length);

    // Try to break at a paragraph
    let pageText = text.substring(start, end);
    const lastNewline = pageText.lastIndexOf('\n\n');
    if (lastNewline > avgCharsPerPage * 0.5) {
      pageText = text.substring(start, start + lastNewline);
    }

    pages.push(pageText.trim());
  }

  return pages;
}

async function generateThumbnails(pdfPath, outputDir, numPages) {
  try {
    const { fromPath } = require('pdf2pic');

    const options = {
      density: 100,
      saveFilename: 'slide',
      savePath: outputDir,
      format: 'png',
      width: 800,
      height: 600
    };

    const convert = fromPath(pdfPath, options);

    console.log('Generating thumbnails...');

    for (let i = 1; i <= numPages; i++) {
      try {
        const result = await convert(i, { responseType: 'image' });
        const paddedNum = i.toString().padStart(3, '0');
        const targetPath = path.join(outputDir, `slide-${paddedNum}.png`);

        // Rename the generated file to match our naming convention
        if (result.path && fs.existsSync(result.path)) {
          fs.renameSync(result.path, targetPath);
        }

        console.log(`Generated thumbnail ${i}/${numPages}`);
      } catch (pageError) {
        console.warn(`Failed to generate thumbnail for page ${i}:`, pageError.message);
      }
    }

    console.log('Thumbnail generation complete.');
  } catch (error) {
    throw new Error(`pdf2pic failed: ${error.message}`);
  }
}

// Run extraction
extractSlides().catch(error => {
  console.error('Error extracting slides:', error);
  process.exit(1);
});
