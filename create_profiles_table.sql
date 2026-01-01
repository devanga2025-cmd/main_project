-- Create profiles table if it doesn't exist
-- Run this in your Supabase SQL Editor

-- Drop table if it exists (only if you want to start fresh)
-- DROP TABLE IF EXISTS profiles CASCADE;

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- If table exists but missing 'name' column, add it
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'name'
  ) THEN
    ALTER TABLE profiles ADD COLUMN name TEXT;
    -- Update existing rows if any
    UPDATE profiles SET name = COALESCE(
      (SELECT raw_user_meta_data->>'name' FROM auth.users WHERE auth.users.id = profiles.id),
      email
    ) WHERE name IS NULL;
    -- Make it NOT NULL after updating
    ALTER TABLE profiles ALTER COLUMN name SET NOT NULL;
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can read own data" ON profiles;
DROP POLICY IF EXISTS "Users can update own data" ON profiles;
DROP POLICY IF EXISTS "Users can insert own data" ON profiles;

-- Policy: Users can read their own data
CREATE POLICY "Users can read own data" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Policy: Users can update their own data
CREATE POLICY "Users can update own data" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Policy: Users can insert their own data
CREATE POLICY "Users can insert own data" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);



