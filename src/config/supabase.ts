import { createClient } from '@supabase/supabase-js';

// Supabase Configuration
// Get your Supabase URL and keys from: https://app.supabase.com/project/_/settings/api

// Supabase URL - Replace with your project URL
// Format: https://[project-ref].supabase.co
// Get your project URL from: https://app.supabase.com/project/_/settings/api
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://uhxfnagtfrxvjegsbzvu.supabase.co';

// Supabase Anon/Publishable Key
// This is a PUBLIC key - safe to include in frontend code
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_X4uNP6iZWFxs9Sg0jUDsEw_IT0nNXlE';

// Validate configuration
if (SUPABASE_URL.includes('your-project-ref') || SUPABASE_URL === 'https://your-project-ref.supabase.co') {
  console.error('⚠️ Supabase URL not configured!');
  console.error('Please update SUPABASE_URL in src/config/supabase.ts or set VITE_SUPABASE_URL in .env.local');
  console.error('Get your URL from: https://app.supabase.com/project/_/settings/api');
}

// Create Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Database table names (update these to match your Supabase schema)
export const TABLES = {
  USERS: 'profiles', // Using 'profiles' table
  EMERGENCY_CONTACTS: 'emergency_contacts',
  EMERGENCY_ALERTS: 'emergency_alerts',
  FEEDBACK: 'feedback',
  MEDIA: 'media_records' // For photos, videos, audio recordings
} as const;

// Export types for database operations
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          email: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
        };
      };
      emergency_contacts: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          phone_number: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          phone_number: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          phone_number?: string;
        };
      };
      emergency_alerts: {
        Row: {
          id: string;
          user_id: string;
          latitude: number;
          longitude: number;
          activated_at: string;
          status: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          latitude: number;
          longitude: number;
          activated_at?: string;
          status?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          latitude?: number;
          longitude?: number;
          status?: string;
        };
      };
      feedback: {
        Row: {
          id: string;
          user_id: string;
          message: string;
          rating: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          message: string;
          rating: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          message?: string;
          rating?: number;
        };
      };
      media_records: {
        Row: {
          id: string;
          user_id: string;
          media_type: 'photo' | 'video' | 'audio';
          file_url: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          media_type: 'photo' | 'video' | 'audio';
          file_url: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          media_type?: 'photo' | 'video' | 'audio';
          file_url?: string;
        };
      };
    };
  };
};

