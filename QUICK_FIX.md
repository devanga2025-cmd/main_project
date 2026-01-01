# Quick Fix for "Could not find the 'name' column" Error

## The Problem
The `profiles` table in your Supabase database is missing the `name` column or doesn't exist.

## The Solution (2 minutes)

### Step 1: Open Supabase SQL Editor
1. Go to: https://app.supabase.com/project/uhxfnagtfrxvjegsbzvu
2. Click **SQL Editor** in the left sidebar
3. Click **New query**

### Step 2: Copy and Paste This SQL

```sql
-- Create profiles table with all required columns
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can read own data" ON profiles;
DROP POLICY IF EXISTS "Users can update own data" ON profiles;
DROP POLICY IF EXISTS "Users can insert own data" ON profiles;

-- Create policies
CREATE POLICY "Users can read own data" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
```

### Step 3: Run the SQL
- Click **Run** button (or press Ctrl+Enter)
- You should see "Success. No rows returned"

### Step 4: Verify
1. Go to **Table Editor** in Supabase
2. You should see the `profiles` table with columns: id, name, email, created_at, updated_at

### Step 5: Test Signup
Try signing up again - the error should be gone!

---

**Note:** If the table already exists but is missing the `name` column, run this instead:

```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE profiles ALTER COLUMN name SET NOT NULL;
```



