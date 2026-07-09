import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xmjuzpahenjsnzvibiiy.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhtanV6cGFoZW5qc256dmliaWl5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyMzU4MDUsImV4cCI6MjA5ODgxMTgwNX0.FQnliCPu86jfvsDzyhJkHSkcodbYKNJrq-lYYwi5kLc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  }
});
