/* ==========================================================================
   Korea Unpacked Community — optional Supabase cloud backend config
   --------------------------------------------------------------------------
   Leave BOTH values as "" to run the community board in local preview mode:
   the 20 seeded threads + posts, answers and upvotes saved in this browser.

   To switch on the shared cloud database (every visitor reads/writes the same board):
     1. Sign in at https://supabase.com/dashboard (free plan, Seoul region ap-northeast-2).
     2. Create a project, open SQL Editor and paste + run:
        korea-unpacked/supabase-community.sql   (tables, RLS policies, seed rows, vote RPC)
     3. Project Settings → API: copy the "Project URL" and the "anon public" key into the
        two strings below, then commit + push. No other front-end code changes are needed —
        community.js detects these values and switches from localStorage to Supabase REST.

   The anon key is a public client key (safe in static HTML); keep Row Level Security ON.
   ========================================================================== */
window.KU_SUPABASE = {
  url: "",
  anonKey: ""
};
