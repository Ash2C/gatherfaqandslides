import { Redis } from '@upstash/redis';

// Initialize Redis client
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

// Keys
const FAQS_KEY = 'gather:faqs';
const SCANNED_KEY = 'gather:scanned-files';

// Default data structure
const defaultFaqData = {
  metadata: { topics: [], totalFAQs: 0 },
  faqs: []
};

export async function getFaqs() {
  const data = await redis.get(FAQS_KEY);
  return data || defaultFaqData;
}

export async function setFaqs(data) {
  await redis.set(FAQS_KEY, data);
}

export async function getScannedFiles() {
  const data = await redis.get(SCANNED_KEY);
  return data || { scannedFiles: [], lastScan: null };
}

export async function setScannedFiles(data) {
  await redis.set(SCANNED_KEY, data);
}

export { redis };
