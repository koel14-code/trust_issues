export interface ParsedEdgeError {
  ok: false;
  code: string;
  message: string;
}

interface EdgeErrorLike {
  message?: string;
  context?: unknown;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function extractFromPayload(payload: unknown): ParsedEdgeError | null {
  if (!isObjectRecord(payload)) return null;
  const code = typeof payload.code === 'string' && payload.code.trim() ? payload.code.trim() : null;
  const message =
    typeof payload.message === 'string' && payload.message.trim()
      ? payload.message.trim()
      : null;

  if (!code && !message) return null;
  return {
    ok: false,
    code: code ?? 'EDGE_FUNCTION_ERROR',
    message: message ?? 'Server request failed.',
  };
}

/**
 * Safely extracts structured `{ ok: false, code, message }` error bodies from
 * `@supabase/supabase-js` `FunctionsHttpError.context` on non-2xx responses.
 * Handles Response objects, pre-parsed objects, malformed JSON, and missing context.
 */
export async function parseEdgeFunctionError(error: unknown): Promise<ParsedEdgeError> {
  const errObj: EdgeErrorLike = isObjectRecord(error) ? (error as EdgeErrorLike) : {};
  const fallbackMessage =
    typeof errObj.message === 'string' && errObj.message.trim()
      ? errObj.message.trim()
      : 'Server request failed.';

  const context = errObj.context;

  if (context && typeof context === 'object') {
    const maybeResponse = context as {
      clone?: () => { json: () => Promise<unknown> };
      json?: () => Promise<unknown>;
    };

    if (typeof maybeResponse.json === 'function') {
      try {
        const readable =
          typeof maybeResponse.clone === 'function' ? maybeResponse.clone() : maybeResponse;
        if (typeof readable.json === 'function') {
          const payload = await readable.json();
          const extracted = extractFromPayload(payload);
          if (extracted) return extracted;
        }
      } catch {
        // Malformed JSON or already-consumed stream — fall through safely.
      }
    } else {
      const extracted = extractFromPayload(context);
      if (extracted) return extracted;
    }
  }

  return {
    ok: false,
    code: 'EDGE_FUNCTION_ERROR',
    message: fallbackMessage,
  };
}
