# Year Cake

Design a cake, top it with your year's achievements (text, photos, or both), and share it as an
Instagram/Facebook post or story. No accounts. Make one alone, or a group cake where friends add their own
toppers via a link. Anyone with a share link can read the cake like a book.

## Run it

```bash
cp .env.example .env        # then fill in the two Supabase values
npm install
npm run dev                 # http://localhost:5173
```

Solo cakes work without Supabase. Group cakes and shareable links need it.

## Supabase setup (once)

1. Create a free project, copy its URL and **anon** key into `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
2. Open the SQL Editor, paste `supabase/migrations/0001_init.sql`, and run it. It creates the tables, locks them
   with Row Level Security, adds the PIN-checked functions, and creates the `topper-images` storage bucket.

Never put the `service_role` key or the database password in a `VITE_` variable: those values ship to the browser.

## Docker

```bash
docker compose up --build   # http://localhost:8080
```

The Supabase values are read from your local `.env` and baked in at build time (they are public values).
Without compose:

```bash
docker build -t cake-year-trend \
  --build-arg VITE_SUPABASE_URL=... --build-arg VITE_SUPABASE_ANON_KEY=... .
docker run -p 8080:8080 cake-year-trend
```

## Routes

| Path | What |
| --- | --- |
| `/` | Landing page |
| `/create` | Solo editor (autosaved in the browser) |
| `/group/new` | Create a group cake |
| `/g/:id` | Group cake: add your topper |
| `/v/:id` | Read-only view with the flip-book |

Design rules live in [DESIGN.md](DESIGN.md) (generated with the `taste-design` skill in `.claude/skills`).
