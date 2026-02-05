import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Default data structure
const defaultFaqData = {
  metadata: { topics: [], totalFAQs: 0 },
  faqs: []
};

export async function getFaqs() {
  const { data, error } = await supabase
    .from('app_data')
    .select('data')
    .eq('key', 'faqs')
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching FAQs:', error);
  }

  return data?.data || defaultFaqData;
}

export async function setFaqs(faqData) {
  const { error } = await supabase
    .from('app_data')
    .upsert({
      key: 'faqs',
      data: faqData,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'key'
    });

  if (error) {
    console.error('Error saving FAQs:', error);
    throw error;
  }
}

export async function getScannedFiles() {
  const { data, error } = await supabase
    .from('app_data')
    .select('data')
    .eq('key', 'scanned_files')
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching scanned files:', error);
  }

  return data?.data || { scannedFiles: [], lastScan: null };
}

export async function setScannedFiles(scannedData) {
  const { error } = await supabase
    .from('app_data')
    .upsert({
      key: 'scanned_files',
      data: scannedData,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'key'
    });

  if (error) {
    console.error('Error saving scanned files:', error);
    throw error;
  }
}

export { supabase };
