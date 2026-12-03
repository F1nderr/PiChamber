/**
 * Reads the model list from an OpenAI-compatible server (llama.cpp included).
 *
 * The browser never talks to the provider server directly: the route in
 * routes.js calls this module so the upstream request is made from the
 * server (no CORS, no client-side credential exposure) and so the parsing
 * rules live in one place.
 *
 * Only the subset of fields the providers UI needs is returned:
 * the model id, trained context window (llama.cpp `meta.n_ctx_train`),
 * input modalities (llama.cpp `architecture.input_modalities`, falling back
 * to text-only) and the server's `owned_by` tag.
 */

const MAX_MODELS = 100;
const MAX_ID_LENGTH = 200;
const REDIRECT_LIMIT = 3;

const DEFAULT_TIMEOUT_MS = 15_000;

/** Stable, non-secret error codes for this module. */
export const FIND_MODELS_CODES = Object.freeze({
  INVALID_BASE_URL: 'INVALID_BASE_URL',
  ENV_KEY_UNSET: 'ENV_KEY_UNSET',
  UPSTREAM_UNREACHABLE: 'UPSTREAM_UNREACHABLE',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  UPSTREAM_BAD_RESPONSE: 'UPSTREAM_BAD_RESPONSE',
});

export class FindModelsError extends Error {
  constructor(code, message, options) {
    super(message);
    this.name = 'FindModelsError';
    this.code = code;
    if (options?.status !== undefined) this.status = options.status;
    if (options?.cause !== undefined) this.cause = options.cause;
  }
}

const normalizeBaseURL = (raw) => {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new FindModelsError(FIND_MODELS_CODES.INVALID_BASE_URL, 'Base URL is required');
  }
  let url;
  try {
    // Tolerate a trailing `/models` so both `/v1` and `/v1/models` work.
    url = new URL(raw.trim().replace(/\/+$/, '').replace(/\/models$/i, ''));
  } catch {
    throw new FindModelsError(FIND_MODELS_CODES.INVALID_BASE_URL, 'Base URL must be a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new FindModelsError(FIND_MODELS_CODES.INVALID_BASE_URL, 'Base URL must start with http:// or https://');
  }
  if (!url.hostname) {
    throw new FindModelsError(FIND_MODELS_CODES.INVALID_BASE_URL, 'Base URL must include a host');
  }
  return url.origin + url.pathname.replace(/\/+$/, '');
};

const ENV_KEY_PATTERN = /^\{env:([^}]+)\}$/;

/**
 * Resolves the provider API key the same way Pi does: a literal key is used
 * as-is, and `{env:VAR_NAME}` is read from this process's environment.
 * An unset env var is an explicit error, not a silent unauthenticated call.
 */
const resolveApiKey = (raw) => {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const envMatch = trimmed.match(ENV_KEY_PATTERN);
  if (envMatch) {
    const envName = envMatch[1].trim();
    if (!envName) return undefined;
    const value = process.env[envName];
    if (typeof value !== 'string' || !value.trim()) {
      throw new FindModelsError(FIND_MODELS_CODES.ENV_KEY_UNSET, `Environment variable ${envName} is not set`);
    }
    return value.trim();
  }
  return trimmed;
};

const isFinitePositiveInteger = (value) => Number.isInteger(value) && value > 0;

const parseModels = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_BAD_RESPONSE, 'Response is not a JSON object');
  }
  const data = Array.isArray(payload.data) ? payload.data : null;
  if (!data) {
    throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_BAD_RESPONSE, 'Response has no data array');
  }
  const models = [];
  for (const entry of data) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const id = typeof entry.id === 'string' ? entry.id.trim() : '';
    if (!id) continue;
    const architecture = entry.architecture && typeof entry.architecture === 'object' && !Array.isArray(entry.architecture)
      ? entry.architecture
      : undefined;
    const inputModalities = Array.isArray(architecture?.input_modalities) ? architecture.input_modalities : null;
    const meta = entry.meta && typeof entry.meta === 'object' && !Array.isArray(entry.meta) ? entry.meta : undefined;
    const contextWindow = isFinitePositiveInteger(meta?.n_ctx_train) ? meta.n_ctx_train : undefined;
    models.push({
      id: id.slice(0, MAX_ID_LENGTH),
      ...(contextWindow !== undefined ? { contextWindow } : {}),
      inputText: architecture ? (inputModalities?.includes('text') ?? true) : true,
      inputImage: architecture ? (inputModalities?.includes('image') ?? false) : false,
      ...(typeof entry.owned_by === 'string' && entry.owned_by.trim() ? { ownedBy: entry.owned_by.trim().slice(0, 100) } : {}),
    });
    if (models.length >= MAX_MODELS) break;
  }
  return models;
};

/**
 * Fetches `<baseURL>/models` and parses the model list.
 *
 * Redirects are followed manually (up to REDIRECT_LIMIT) and the
 * Authorization header is dropped whenever the redirect changes origin, so
 * a credential never leaks to a third-party host.
 */
export async function findModelsFromBaseURL(baseURL, options = {}) {
  const {
    apiKey,
    fetchImpl = fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options ?? {};
  const base = normalizeBaseURL(baseURL);
  const originalOrigin = new URL(base).origin;
  let trimmedKey = resolveApiKey(apiKey);

  let url = `${base}/models`;
  let response;
  let redirects = 0;
  for (;;) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          // The credential only travels with requests on the original origin.
          ...(trimmedKey && new URL(url).origin === originalOrigin ? { Authorization: `Bearer ${trimmedKey}` } : {}),
        },
        signal: controller.signal,
      });
    } catch (error) {
      throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_UNREACHABLE, 'Could not reach the server', { cause: error });
    } finally {
      clearTimeout(timeout);
    }
    if (response && response.status >= 300 && response.status < 400) {
      const location = response.headers?.get?.('location');
      if (!location || redirects >= REDIRECT_LIMIT) {
        throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_ERROR, `Redirect not followed (HTTP ${response.status})`, { status: response.status });
      }
      let next;
      try {
        next = new URL(location, url).toString();
      } catch {
        throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_ERROR, `Redirect target is not a valid URL (HTTP ${response.status})`, { status: response.status });
      }
      url = next;
      // Drop the credential when the redirect leaves the original origin.
      if (new URL(next).origin !== originalOrigin) {
        trimmedKey = undefined;
      }
      redirects += 1;
      continue;
    }
    break;
  }

  if (!response.ok) {
    throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_ERROR, `The server answered with HTTP ${response.status}`, { status: response.status });
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new FindModelsError(FIND_MODELS_CODES.UPSTREAM_BAD_RESPONSE, 'The server did not return JSON', { cause: error });
  }

  return { models: parseModels(payload), source: 'openai-compatible' };
}
