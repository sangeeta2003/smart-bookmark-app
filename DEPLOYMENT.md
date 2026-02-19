# 🚀 Vercel Deployment Guide

Step-by-step guide to deploy your Smart Bookmark App to Vercel.

---

## ✅ Pre-Deployment Checklist

Before deploying, make sure:

- [ ] Your code is pushed to **GitHub** (or GitLab/Bitbucket)
- [ ] Supabase project is set up with:
  - [ ] `bookmarks` table created
  - [ ] RLS policies enabled
  - [ ] Realtime enabled for `bookmarks` table
  - [ ] Google OAuth provider configured
- [ ] You have your Supabase credentials ready:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## 📦 Step 1: Push Code to GitHub

If you haven't already:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Smart Bookmark App"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git branch -M main
git push -u origin main
```

**Important:** Make sure `.env.local` is **NOT** committed (it's already in `.gitignore`).

---

## 🌐 Step 2: Deploy to Vercel

### Option A: Via Vercel Dashboard (Recommended)

1. **Go to [vercel.com](https://vercel.com)** and sign in (use GitHub to connect).

2. **Click "Add New..." → "Project"**

3. **Import your GitHub repository:**
   - Find `smart-bookmark-app` in the list
   - Click **"Import"**

4. **Configure Project:**
   - **Framework Preset:** Next.js (auto-detected)
   - **Root Directory:** `./` (default)
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `.next` (default)
   - **Install Command:** `npm install` (default)

5. **Add Environment Variables:**
   - Click **"Environment Variables"** section
   - Add these two variables:

     | Name | Value |
     |------|-------|
     | `NEXT_PUBLIC_SUPABASE_URL` | `https://yltgivgyuphqlixuyviy.supabase.co` |
     | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your anon key from Supabase |

   - Make sure both are set for **Production**, **Preview**, and **Development** environments.

6. **Click "Deploy"**

7. **Wait for deployment** (usually 1-3 minutes)

8. **Copy your live URL** (e.g., `https://smart-bookmark-app.vercel.app`)

---

### Option B: Via Vercel CLI

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login to Vercel
vercel login

# Deploy (from project root)
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account
# - Link to existing project? No
# - Project name? smart-bookmark-app
# - Directory? ./
# - Override settings? No

# Add environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY

# Deploy to production
vercel --prod
```

---

## 🔧 Step 3: Update Supabase Settings

After you get your Vercel URL, update Supabase:

### 3.1 Update Site URL

1. Go to **Supabase Dashboard → Authentication → URL Configuration**
2. Set **Site URL** to your Vercel URL:
   ```
   https://your-app-name.vercel.app
   ```

### 3.2 Update Google OAuth Redirect URI

1. Go to **Google Cloud Console → APIs & Services → Credentials**
2. Click your **OAuth 2.0 Client ID**
3. Under **Authorized redirect URIs**, add:
   ```
   https://yltgivgyuphqlixuyviy.supabase.co/auth/v1/callback
   ```
   (This should already be there, but verify it's present)

4. **Also add your Vercel URL** (optional, for direct redirects):
   ```
   https://your-app-name.vercel.app/
   ```

---

## ✅ Step 4: Test Your Deployment

1. **Visit your Vercel URL** (e.g., `https://smart-bookmark-app.vercel.app`)

2. **Test Google Login:**
   - Click "Continue with Google"
   - Complete OAuth flow
   - You should be redirected back to your Vercel app

3. **Test Bookmarks:**
   - Add a bookmark (URL + title)
   - Verify it appears in the list
   - Open the same URL in another tab/window
   - Add another bookmark in one tab → it should appear in the other tab **in real-time**

4. **Test Delete:**
   - Delete a bookmark
   - Verify it disappears from the list

---

## 🔍 Troubleshooting

### Issue: "Google sign-in failed"

**Solution:**
- Check that your Vercel URL is added to **Supabase → Authentication → URL Configuration → Site URL**
- Verify Google OAuth redirect URI includes: `https://yltgivgyuphqlixuyviy.supabase.co/auth/v1/callback`

### Issue: "Could not find the table 'public.bookmarks'"

**Solution:**
- Make sure you ran the SQL to create the `bookmarks` table in Supabase
- Check that RLS policies are enabled

### Issue: "Environment variables not found"

**Solution:**
- Go to **Vercel Dashboard → Your Project → Settings → Environment Variables**
- Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set
- Redeploy after adding variables

### Issue: "Realtime not working"

**Solution:**
- Go to **Supabase → Database → Replication → Realtime**
- Make sure `public.bookmarks` table has Realtime enabled

---

## 📝 Post-Deployment

### Custom Domain (Optional)

1. Go to **Vercel Dashboard → Your Project → Settings → Domains**
2. Add your custom domain
3. Update **Supabase Site URL** to match your custom domain
4. Update **Google OAuth redirect URIs** if needed

### Monitoring

- Check **Vercel Dashboard → Deployments** for build logs
- Check **Supabase Dashboard → Logs** for API errors
- Use browser DevTools → Network tab to debug API calls

---

## 🎉 You're Done!

Your Smart Bookmark App is now live on Vercel with:
- ✅ Google OAuth authentication
- ✅ Private bookmarks per user
- ✅ Real-time updates across tabs
- ✅ Full CRUD operations

Share your live URL and enjoy! 🚀
