# Quick Setup Instructions

## Fix the Network Error

The network error you're seeing means the Supabase URL is not configured. Follow these steps:

### Step 1: Get Your Supabase Project URL

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Sign in or create an account
3. Create a new project (or select an existing one)
4. Go to **Settings** → **API**
5. Copy your **Project URL** (it looks like: `https://xxxxxxxxxxxxx.supabase.co`)

### Step 2: Update the Configuration

**Option A: Update the config file directly**

Open `src/config/supabase.ts` and replace line 9:

```typescript
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://YOUR-ACTUAL-PROJECT-URL.supabase.co';
```

Replace `YOUR-ACTUAL-PROJECT-URL` with your actual project reference from Step 1.

**Option B: Use environment variable (Recommended)**

1. Create a file named `.env.local` in the root directory (same level as `package.json`)
2. Add this content:

```env
VITE_SUPABASE_URL=https://YOUR-ACTUAL-PROJECT-URL.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_X4uNP6iZWFxs9Sg0jUDsEw_IT0nNXlE
```

Replace `YOUR-ACTUAL-PROJECT-URL` with your actual project reference.

3. **Restart your dev server** after creating/updating `.env.local`

### Step 3: Create the Database Tables

1. In your Supabase dashboard, go to **SQL Editor**
2. Run the SQL scripts from `DATABASE_SETUP.md`
3. Start with the `profiles` table

### Step 4: Test

Try signing up again. The network error should be resolved!

## Troubleshooting

- **Still getting network error?** Make sure you restarted the dev server after updating the URL
- **Can't find your project URL?** Check the Supabase dashboard → Settings → API
- **Getting authentication errors?** Make sure you've created the `profiles` table in your database



