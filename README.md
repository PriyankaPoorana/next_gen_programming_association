# Next Gen Programming Association

Static student learning website with Python and SQL syllabuses, student
signup/login, and a Supabase-backed student profile.

## Local preview

From this folder, run `python -m http.server 8000`, then visit
`http://localhost:8000/`. Stop the server with Ctrl+C.

## Student accounts

Signup and login require a Supabase project. See
[SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for project configuration and database
setup. Until the project URL and publishable key are configured, the account
forms intentionally do not send or store information.
