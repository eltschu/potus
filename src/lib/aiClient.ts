import { supabase } from '@/integrations/supabase/client';

/**
 * Drop-in replacement for supabase.functions.invoke('potus-ai', { body }).
 * When local AI mode is enabled (localStorage flag + running in Electron),
 * routes to the local Ollama proxy server instead of the Supabase edge function.
 */
export async function invokeAI(body: Record<string, unknown>): Promise<{ data: any; error: any }> {
  const localMode = localStorage.getItem('localAiMode') === 'true';
  if (localMode && window.__ELECTRON__) {
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    const api = window.electronAPI;
    if (!api) return { data: null, error: new Error('Desktop AI connection is unavailable. Restart the game.') };
    try {
      const result = await api.invokeLocalAI({ ...body, authToken: token ? `Bearer ${token}` : '' });
      return { data: result.data, error: result.error ? new Error(result.error.message) : null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  }
  return supabase.functions.invoke('potus-ai', { body });
}
