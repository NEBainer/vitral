import { InjectionToken } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './configuracion';

/** Un solo cliente para toda la app. Es un token para poder reemplazarlo en los tests. */
export const SUPABASE = new InjectionToken<SupabaseClient>('supabase', {
  providedIn: 'root',
  factory: () => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY),
});
