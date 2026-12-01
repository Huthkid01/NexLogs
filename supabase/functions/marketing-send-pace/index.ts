import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

/**
 * Network-backed delay for marketing campaign pacing.
 * Browser setTimeout is throttled in background tabs; awaiting this fetch is not.
 */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, baggage, sentry-trace, traceparent, tracestate',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_PACE_MS = 60_000;
const DEFAULT_PACE_MS = 1_000;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing authorization header' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Missing Supabase environment configuration' }, 500);
    }

    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError || profile?.role !== 'admin') {
      return jsonResponse({ error: 'Forbidden' }, 403);
    }

    let ms = DEFAULT_PACE_MS;
    try {
      const body = await req.json();
      const requested = Number(body?.ms);
      if (Number.isFinite(requested) && requested > 0) {
        ms = Math.min(Math.floor(requested), MAX_PACE_MS);
      }
    } catch {
      // Keep default.
    }

    await sleep(ms);
    return jsonResponse({ ok: true, ms });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Pace wait failed';
    console.error('[marketing-send-pace]', message);
    return jsonResponse({ error: message }, 500);
  }
});
