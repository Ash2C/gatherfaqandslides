import { setScannedFiles } from '../_db.js';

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
    // Reset the scanned files list
    await setScannedFiles({ scannedFiles: [], lastScan: null });

    return res.status(200).json({
      message: 'Scanned files list has been reset. You can now re-scan all files.',
      success: true
    });
  } catch (error) {
    console.error('Error resetting scanned files:', error);
    return res.status(500).json({ error: error.message });
  }
}
