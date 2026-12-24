MANVEX — UPGRADED FRONTEND

What's improved:
- Responsive Arabic RTL design for desktop, tablet, and mobile.
- Better loading and error states for Supabase queries.
- Search and category filters.
- Work details and chapter list.
- Reader dialog with previous/next page controls.
- Safer text rendering and image URL validation.
- Auth sign-up/sign-in with email redirect to the deployed site.

IMPORTANT SETUP:
1) Open config.js and replace PASTE_PUBLISHABLE_KEY_HERE with your existing Supabase Publishable key.
2) Do NOT use a Secret key or service_role key in frontend code.
3) In Supabase > Authentication > URL Configuration:
   - Site URL: your GitHub Pages URL, including /Manvex/
   - Add the same URL to Redirect URLs.
4) The code expects the existing tables: manhwas, chapters, chapter_pages.
   It expects chapter_pages.image_url and chapter_pages.chapter_id.
5) Upload the contents of this folder to the root of your GitHub repository, replacing the previous frontend files.

This frontend is intended for stories/images you own or are authorized to publish.
No admin/upload dashboard is included in this version.
