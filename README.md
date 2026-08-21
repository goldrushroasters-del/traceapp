# Gold Rush Roasting Co. — Traceability Ledger

A shared batch/lot traceability app. Anyone with the link can log batches and shipments, and everyone sees the same data.

## 1. Create a free Supabase project (the shared database)

1. Go to https://supabase.com and sign up (free tier is enough).
2. Click **New project**. Name it anything (e.g. `gold-rush-traceability`), set a database password (save it somewhere), pick a region close to BC (e.g. `West US` or `Canada Central` if offered), and create it.
3. Once it's ready, go to the **SQL Editor** (left sidebar) and run this to create the two tables:

```sql
create table batches (
  id uuid primary key default gen_random_uuid(),
  lot_code text not null,
  date_str text not null,
  roast_id text not null,
  loc_id text not null,
  supplier text,
  supplier_ref text,
  qty_kg numeric,
  format text,
  notes text,
  created_at timestamptz default now()
);

create table distributions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references batches(id),
  customer text not null,
  qty numeric,
  date_str text not null,
  created_at timestamptz default now()
);

alter table batches enable row level security;
alter table distributions enable row level security;

create policy "allow all on batches" on batches for all using (true) with check (true);
create policy "allow all on distributions" on distributions for all using (true) with check (true);
```

> Note: the policies above allow anyone with your site's link to read and write data — fine for a small, trusted, family-run tool, but worth knowing. If you ever want to lock it down further (e.g. require a login), let me know and I can add that.

4. Go to **Project Settings → API**. Copy the **Project URL** and the **anon public** key — you'll need both in step 3 below.

## 2. Put the code on GitHub

1. Create a free account at https://github.com if you don't have one.
2. Create a new repository (e.g. `gold-rush-traceability`).
3. Upload every file in this folder to that repository (drag-and-drop via "Add file → Upload files" works, or use `git` if you're comfortable with it).

## 3. Deploy on Netlify

1. Go to https://netlify.com and sign up (free tier) — easiest is "Sign up with GitHub."
2. Click **Add new site → Import an existing project**, and choose your `gold-rush-traceability` GitHub repo.
3. Netlify will auto-detect the build settings from this project, but confirm:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Before clicking deploy, click **Add environment variables** and add:
   - `VITE_SUPABASE_URL` = (the Project URL from step 1.4)
   - `VITE_SUPABASE_ANON_KEY` = (the anon public key from step 1.4)
5. Click **Deploy site**. After a minute or two, Netlify gives you a live URL (something like `gold-rush-traceability.netlify.app`) — that's your working app, shareable with anyone in the family.

## Making changes later

Any time you (or I) update the code and push it to GitHub, Netlify automatically rebuilds and redeploys the live site — no extra steps needed.
