/**
 * CORS header helper for Supabase Edge Functions.
 * Set `CORS_ORIGIN` in Supabase Function Secrets (comma-separated allowed origins)
 * to lock down production requests to your deployed frontend domain.
 */
export function getCorsHeaders(req: Request): Record<string, string> {
  const rawAllowed = Deno.env.get('CORS_ORIGIN')?.trim();
  const requestOrigin = req.headers.get('origin')?.trim() ?? '';

  let allowOrigin = '*';
  if (rawAllowed && rawAllowed !== '*') {
    const allowedList = rawAllowed
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    if (requestOrigin && allowedList.includes(requestOrigin)) {
      allowOrigin = requestOrigin;
    } else if (allowedList.length > 0) {
      allowOrigin = allowedList[0];
    }
  } else if (requestOrigin) {
    allowOrigin = requestOrigin;
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-session-token, x-cleanup-secret',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

export function handleCorsPreflight(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: getCorsHeaders(req) });
  }
  return null;
}
