# Next Gen Programming Association

Static student learning website with public Python and SQL syllabuses,
Supabase-backed student accounts, and sign-in protected starter lessons.

## Local preview

From this folder, run `python -m http.server 8000`, then visit
`http://localhost:8000/`. Stop the server with Ctrl+C.

## Student accounts

Signup and login require a Supabase project. See
[SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for project configuration and database
setup, including the additional SQL migration for member lessons. Until the
project URL and publishable key are configured, account forms and lesson
requests do not send or store information.
