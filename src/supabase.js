import { createClient } from '@supabase/supabase-js'

// This app never signs anyone in — it only reads/writes a couple of tables
// with the anon key — so the session auto-refresh machinery below has nothing
// to refresh. Left enabled, it retries on every tab visibility change and
// fights other open tabs over a shared browser lock, throwing an uncaught
// "LockManager lock ... immediately failed" error in the console.
export const supabase = createClient(
  'https://zczeouminjzkrcxyrgwk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjemVvdW1pbmp6a3JjeHlyZ3drIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxMjUyNzYsImV4cCI6MjA5NTcwMTI3Nn0.Zf1uSUeMHR_9VQaml9p8NIOFr9OuM39gsPs5v4yRSno',
  { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
)