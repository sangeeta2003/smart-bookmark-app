## Smart Bookmark App

Simple, private, realtime bookmark manager built with:

- **Next.js App Router**
- **Supabase** (Auth, Database, Realtime)
- **Tailwind CSS** (Next.js Tailwind app template)

Bookmarks are **private per user**, use **Google OAuth only**, and the list updates **in real-time across tabs**.

---

### 1. Supabase setup

1. **Create a new Supabase project**
   - Go to the Supabase dashboard and create a project.
   - Under **Project Settings → API**, copy:
     - `Project URL`
     - `anon public` key

2. **Create the `bookmarks` table**

   In the Supabase SQL editor, run:

   ```sql
   create table if not exists public.bookmarks (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null references auth.users(id) default auth.uid(),
     url text not null,
     title text not null,
     created_at timestamptz not null default now()
   );
   ```

3. **Enable Row Level Security (RLS)** and policies

   In the table editor:

   - Enable **Row Level Security** for the `bookmarks` table.
   - Add these policies:

   ```sql
   -- A user can see only their own bookmarks
   create policy "Select own bookmarks"
     on public.bookmarks
     for select
     using (auth.uid() = user_id);

   -- A user can insert bookmarks only for themself
   create policy "Insert own bookmarks"
     on public.bookmarks
     for insert
     with check (auth.uid() = user_id);

   -- A user can delete only their own bookmarks
   create policy "Delete own bookmarks"
     on public.bookmarks
     for delete
     using (auth.uid() = user_id);
   ```

4. **Enable Realtime on the table**

   - Go to **Database → Replication → Realtime**
   - Enable Realtime for the `public.bookmarks` table.

5. **Enable Google OAuth provider**

   - Go to **Authentication → Providers → Google**
   - Configure Google OAuth (Client ID/Secret).
   - Set the **redirect URL** to your app origin, e.g.:
     - `http://localhost:3000/` for local dev
     - `https://your-vercel-domain.vercel.app/` in production

---

### 2. Environment variables

Create a `.env.local` file in the project root (or copy from `.env.local.example`):

```bash
cp .env.local.example .env.local
```

Fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

These are used both on the client and server via the Supabase JS client.

---

### 3. Run locally

Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Then open `http://localhost:3000` in your browser.

Flow:

- Click **“Continue with Google”** to sign in (Google OAuth only).
- Add bookmarks (URL + title).
- Open another tab to the same URL and watch bookmarks appear/delete **in real-time**.

---

### 4. Deploy to Vercel

📖 **Detailed deployment guide:** See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions.

**Quick steps:**

1. **Push the repo to GitHub** (or GitLab/Bitbucket).
2. In **Vercel**, click **New Project** and import this repo.
3. In the project settings on Vercel, set these **Environment Variables**:

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

4. Trigger a **Deploy**.
5. Update **Supabase → Authentication → URL Configuration → Site URL** to your Vercel URL.
6. Make sure the **Google OAuth redirect URL** in Supabase includes your Vercel URL.

Once deployed, your live app URL from Vercel should:

- Allow Google login
- Let users create/delete bookmarks
- Keep each user’s bookmarks private via RLS
- Update bookmark lists in real-time across open tabs

---

### 5. Notes

- **Auth**: only Google OAuth via Supabase (`supabase.auth.signInWithOAuth({ provider: "google" })`).
- **Privacy**: enforced by Supabase RLS policies on the `bookmarks` table.
- **Realtime**: uses Supabase Realtime `postgres_changes` subscription on `bookmarks` filtered by `user_id`.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
