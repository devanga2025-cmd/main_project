import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uhxfnagtfrxvjegsbzvu.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_X4uNP6iZWFxs9Sg0jUDsEw_IT0nNXlE';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function checkBucket() {
    console.log('Checking connection to:', SUPABASE_URL);

    // 1. Try to list buckets (might fail due to permissions, but let's see)
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();

    if (listError) {
        console.log('List buckets error (expected if restricted):', listError.message);
    } else {
        console.log('Buckets found:', buckets.map(b => b.name));
        const mediaBucket = buckets.find(b => b.name === 'media');
        if (mediaBucket) {
            console.log('✅ "media" bucket exists.');
        } else {
            console.error('❌ "media" bucket NOT found in list.');
        }
    }

    // 2. Try to verify specific bucket access
    const { data, error } = await supabase.storage.getBucket('media');

    if (error) {
        console.error('❌ Error accessing "media" bucket:', error.message);
    } else {
        console.log('✅ Successfully accessed "media" bucket info:', data);
    }
}

checkBucket();
