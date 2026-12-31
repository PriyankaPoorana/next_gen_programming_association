# Supabase setup

The signup, login, and student-account pages use Supabase Auth and the
`public.student_profiles` table. The site does not submit or store form data
until this setup is complete.

1. Create a Supabase project.
2. In the project's SQL Editor, run `supabase-schema.sql`.
3. In the SQL Editor, run `supabase-learning-schema.sql` to add the starter
   lessons. Lesson rows are readable only by signed-in users through Row Level
   Security.
4. In the project dashboard, open **Connect** or **Project Settings → API
   Keys**. Copy the Project URL and the **publishable** key (or legacy `anon`
   key) into `supabase-config.js`:

   ```js
   window.NGPA_SUPABASE_CONFIG = {
     url: "https://YOUR_PROJECT_REF.supabase.co",
     publishableKey: "YOUR_SUPABASE_PUBLISHABLE_KEY"
   };
   ```

   A publishable/anon key is intended for browser use with Row Level Security
   enabled. Never put a `service_role` or secret key in this public repository.
5. In **Authentication → URL Configuration**, set the Site URL to the deployed
   GitHub Pages URL and add that URL plus `http://localhost:8000/**` to the
   allowed redirect URLs.
6. Keep email confirmation enabled. After confirmation, students can log in
   and view their own profiles at `student-dashboard.html`.
7. Run locally from this folder with `python -m http.server 8000`, then open
   `http://localhost:8000/`. Use a test email address while checking signup.

Supabase Auth stores account emails and password hashes. The trigger in
`supabase-schema.sql` creates each profile row, and the `student_profiles`
table stores country, age, optional gender, school/college/work details,
programming interests, optional WhatsApp number, and consent timestamps.
The table's Row Level Security policy allows a student to read only their own
row; the project owner can manage all rows in the Supabase dashboard.

The `learning_lessons` table created by `supabase-learning-schema.sql` allows
read access only to authenticated users. The learning page fetches lesson
content only after sign-in. Python and SQL practice links open third-party
websites; students should not enter personal or sensitive information there.

The under-18 checkbox records a self-declaration, not independently verified
guardian approval. Set up an appropriate guardian-verification process and
review applicable privacy requirements before accepting real minor accounts.
