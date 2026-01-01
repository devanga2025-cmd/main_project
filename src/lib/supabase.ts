import { supabase, TABLES } from '@/config/supabase';
import type { Database } from '@/config/supabase';

// Type helpers
type User = Database['public']['Tables']['profiles']['Row'];
type EmergencyContact = Database['public']['Tables']['emergency_contacts']['Row'];
type EmergencyAlert = Database['public']['Tables']['emergency_alerts']['Row'];
type Feedback = Database['public']['Tables']['feedback']['Row'];
type Media = Database['public']['Tables']['media_records']['Row'];

// ==================== AUTHENTICATION ====================

/**
 * Sign up a new user
 */
export const signUp = async (email: string, password: string, name: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
      },
    },
  });

  if (error) throw error;

  // Create user profile in profiles table
  if (data.user) {
    const { error: profileError } = await supabase
      .from(TABLES.USERS) // This is 'profiles' table
      .insert({
        id: data.user.id,
        email: data.user.email!,
        full_name: name,
      });

    if (profileError) {
      console.error("Profile creation error:", profileError);
      // If it's a column error, provide helpful message

      throw profileError;
    }
  }

  return data;
};

/**
 * Sign in an existing user
 */
export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
};

/**
 * Sign out the current user
 */
export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

/**
 * Get the current session
 */
export const getSession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
};

/**
 * Get the current user
 */
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};

/**
 * Get user profile from profiles table
 */
export const getUserProfile = async (userId?: string): Promise<User | null> => {
  // If userId is not provided, get current user
  let targetUserId = userId;
  if (!targetUserId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    targetUserId = user.id;
  }

  const { data, error } = await supabase
    .from(TABLES.USERS) // This is 'profiles' table
    .select('*')
    .eq('id', targetUserId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw error;
  }

  return data;
};

/**
 * Get current user's profile (convenience function)
 */
export const getProfile = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw error;
  }

  return data;
};

// ==================== EMERGENCY CONTACTS ====================

/**
 * Get emergency contacts for a user
 */
export const getEmergencyContacts = async (userId: string): Promise<EmergencyContact[]> => {
  const { data, error } = await supabase
    .from(TABLES.EMERGENCY_CONTACTS)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
};

/**
 * Save emergency contacts for a user
 */
export const saveEmergencyContacts = async (
  userId: string,
  contacts: Array<{ name: string; phone: string }>
) => {
  // Delete existing contacts
  const { error: deleteError } = await supabase
    .from(TABLES.EMERGENCY_CONTACTS)
    .delete()
    .eq('user_id', userId);

  if (deleteError) {
    console.error("Error deleting old contacts:", deleteError);
    // Don't throw here, try to insert anyway to be safe? Or maybe throw?
    // If delete fails, we might end up with duplicates if we proceed.
    throw deleteError;
  }

  // Insert new contacts (filter out empty ones)
  const validContacts = contacts.filter(c => c.name && c.phone);

  if (validContacts.length === 0) return [];

  const { data, error } = await supabase
    .from(TABLES.EMERGENCY_CONTACTS)
    .insert(
      validContacts.map(contact => ({
        user_id: userId,
        name: contact.name,
        phone_number: contact.phone,
      }))
    )
    .select();

  if (error) {
    console.error("Error inserting contacts:", error);
    throw error;
  }
  return data || [];
};

// ==================== EMERGENCY ALERTS ====================

/**
 * Create an emergency alert
 */
export const createEmergencyAlert = async (
  userId: string,
  latitude: number,
  longitude: number
): Promise<EmergencyAlert> => {
  const { data, error } = await supabase
    .from(TABLES.EMERGENCY_ALERTS)
    .insert({
      user_id: userId,
      latitude,
      longitude,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Get emergency alerts for a user
 */
export const getEmergencyAlerts = async (userId: string): Promise<EmergencyAlert[]> => {
  const { data, error } = await supabase
    .from(TABLES.EMERGENCY_ALERTS)
    .select('*')
    .eq('user_id', userId)
    .order('activated_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

// ==================== FEEDBACK ====================

/**
 * Submit feedback
 */
export const submitFeedback = async (
  userId: string,
  message: string,
  rating: number
): Promise<Feedback> => {
  const { data, error } = await supabase
    .from(TABLES.FEEDBACK)
    .insert({
      user_id: userId,
      message,
      rating,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

// ==================== MEDIA ====================

/**
 * Upload media file (photo, video, or audio)
 */
export const uploadMedia = async (
  blob: Blob | File,
  type: 'photo' | 'video' | 'audio'
): Promise<Media> => {
  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("User not authenticated");

  // Determine file extension and content type
  let fileExt = 'bin';
  let contentType = 'application/octet-stream';

  if (type === 'photo') {
    fileExt = 'png';
    contentType = 'image/png';
  } else if (type === 'video') {
    fileExt = 'webm';
    contentType = 'video/webm';
  } else if (type === 'audio') {
    fileExt = 'webm';
    contentType = 'audio/webm';
  }

  // If it's a File object, try to use its real extension/type
  if (blob instanceof File && blob.name) {
    const ext = blob.name.split('.').pop();
    if (ext) fileExt = ext;
    if (blob.type) contentType = blob.type;
  }

  const fileName = `${user.id}/${Date.now()}.${fileExt}`;
  const filePath = `${type}s/${fileName}`;

  // Upload file to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from('media')
    .upload(filePath, blob, {
      contentType,
      upsert: false
    });

  if (uploadError) throw uploadError;

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('media')
    .getPublicUrl(filePath);

  // Save media record to database

  console.log("Attempting DB insert with:", {
    table: TABLES.MEDIA,
    payload: {
      user_id: user.id,
      media_type: type,
      file_url: publicUrl,
    }
  });

  const { data, error } = await supabase
    .from(TABLES.MEDIA)
    .insert({
      user_id: user.id,
      media_type: type,
      file_url: publicUrl,
    })
    .select()
    .single();

  if (error) {
    console.error("Supabase DB Insert Error:", error);
    throw error;
  }
  return data;
};

/**
 * Get media files for a user
 */
export const getUserMedia = async (userId: string, type?: 'photo' | 'video' | 'audio'): Promise<Media[]> => {
  let query = supabase
    .from(TABLES.MEDIA)
    .select('*')
    .eq('user_id', userId);

  if (type) {
    query = query.eq('media_type', type);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

// ==================== REALTIME SUBSCRIPTIONS ====================

/**
 * Subscribe to emergency alerts for a user
 */
export const subscribeToEmergencyAlerts = (
  userId: string,
  callback: (alert: EmergencyAlert) => void
) => {
  return supabase
    .channel(`emergency_alerts:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: TABLES.EMERGENCY_ALERTS,
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        callback(payload.new as EmergencyAlert);
      }
    )
    .subscribe();
};

