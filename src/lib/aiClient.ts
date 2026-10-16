import { supabase } from '@/integrations/supabase/client';

const LOCAL_AI_PORT = 7654;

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
    try {
      const res = await fetch(`http://127.0.0.1:${LOCAL_AI_PORT}/potus-ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, authToken: token ? `Bearer ${token}` : '' }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => 'Local AI request failed');
        return { data: null, error: new Error(errText) };
      }
      return { data: await res.json(), error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  }
  return supabase.functions.invoke('potus-ai', { body });
}
