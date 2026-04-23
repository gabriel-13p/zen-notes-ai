import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hqppccbinvbnkbwznsih.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxcHBjY2JpbnZibmtid3puc2loIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzMjEyMjgsImV4cCI6MjA3ODg5NzIyOH0.T9mw_sSx8p5kV6cgD_piro9mjBHvAwnoP96xsaM--WQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
