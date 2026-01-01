# Supabase Database Setup Guide

This project uses Supabase for database and authentication. Follow these steps to set up your database.

## 1. Get Your Supabase Project URL

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project (or create a new one)
3. Go to **Settings** → **API**
4. Copy your **Project URL** (format: `https://[project-ref].supabase.co`)

## 2. Update Configuration

Update `src/config/supabase.ts` with your Supabase project URL:

```typescript
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://YOUR-PROJECT-REF.supabase.co';
```

Or create a `.env.local` file in the root directory:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_X4uNP6iZWFxs9Sg0jUDsEw_IT0nNXlE
```

## 3. Create Database Tables

Run these SQL commands in your Supabase SQL Editor:

### Profiles Table
```sql
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own data
CREATE POLICY "Users can read own data" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Policy: Users can update their own data
CREATE POLICY "Users can update own data" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Policy: Users can insert their own data
CREATE POLICY "Users can insert own data" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
```

### Emergency Contacts Table
```sql
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own contacts" ON emergency_contacts
  FOR ALL USING (auth.uid() = user_id);
```

### Emergency Alerts Table
```sql
CREATE TABLE IF NOT EXISTS emergency_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  activated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'active'
);

ALTER TABLE emergency_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own alerts" ON emergency_alerts
  FOR ALL USING (auth.uid() = user_id);
```

### Feedback Table
```sql
CREATE TABLE IF NOT EXISTS feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own feedback" ON feedback
  FOR ALL USING (auth.uid() = user_id);
```

### Media Table
```sql
CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('photo', 'video', 'audio')),
  url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own media" ON media
  FOR ALL USING (auth.uid() = user_id);
```

## 4. Set Up Storage Bucket

1. Go to **Storage** in your Supabase dashboard
2. Create a new bucket named `media`
3. Make it **Public** (or set up proper policies)
4. Add storage policies:

```sql
-- Allow authenticated users to upload
CREATE POLICY "Users can upload own media" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'media' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow users to read their own media
CREATE POLICY "Users can read own media" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'media' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow public read access (optional, for sharing)
CREATE POLICY "Public can read media" ON storage.objects
  FOR SELECT USING (bucket_id = 'media');
```

## 5. Enable Realtime (Optional)

If you want real-time updates for emergency alerts:

1. Go to **Database** → **Replication**
2. Enable replication for the `emergency_alerts` table

## 6. Usage

Import and use the database functions in your components:

```typescript
import { signUp, signIn, getEmergencyContacts, saveEmergencyContacts } from '@/lib/supabase';

// Sign up
await signUp(email, password, name);

// Sign in
await signIn(email, password);

// Get emergency contacts
const contacts = await getEmergencyContacts(userId);

// Save emergency contacts
await saveEmergencyContacts(userId, contacts);
```

## API Key

Your Supabase publishable key is already configured:
- **Key**: `sb_publishable_X4uNP6iZWFxs9Sg0jUDsEw_IT0nNXlE`

Make sure to update the `SUPABASE_URL` in `src/config/supabase.ts` with your actual project URL.

