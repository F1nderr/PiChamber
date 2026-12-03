import { afterEach, describe, expect, it, vi } from 'vitest';
import { findModelsFromBaseURL, FindModelsError, FIND_MODELS_CODES } from './find-models.js';

const jsonResponse = (body, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: {
    get: (name) => headers[name.toLowerCase()] ?? null,
  },
  json: async () => body,
});

const llamaPayload = {
  object: 'list',
  data: [
    {
      id: 'ggml-org/gemma-3-4b-it-GGUF:Q4_K_M',
      object: 'model',
      created: 1730000000,
      owned_by: 'llama.cpp',
      architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
      meta: { n_ctx_train: 8192 },
    },
    {
      id: 'plain-model',
      object: 'model',
      created: 1730000000,
      owned_by: 'openai',
    },
  ],
};

afterEach(() => {
  delete process.env.PICHAMBER_TEST_FIND_MODELS_KEY;
});

describe('findModelsFromBaseURL', () => {
  it('rejects a missing or non-http base URL', async () => {
    await expect(findModelsFromBaseURL('')).rejects.toMatchObject({ code: FIND_MODELS_CODES.INVALID_BASE_URL });
    await expect(findModelsFromBaseURL('not a url')).rejects.toMatchObject({ code: FIND_MODELS_CODES.INVALID_BASE_URL });
    await expect(findModelsFromBaseURL('ftp://example.com/v1')).rejects.toMatchObject({ code: FIND_MODELS_CODES.INVALID_BASE_URL });
  });

  it('parses an OpenAI-compatible model list with llama.cpp metadata', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(llamaPayload));
    const result = await findModelsFromBaseURL('http://localhost:9931/v1', { fetchImpl });
    expect(result.source).toBe('openai-compatible');
    expect(result.models).toEqual([
      {
        id: 'ggml-org/gemma-3-4b-it-GGUF:Q4_K_M',
        contextWindow: 8192,
        inputText: true,
        inputImage: true,
        ownedBy: 'llama.cpp',
      },
      { id: 'plain-model', inputText: true, inputImage: false, ownedBy: 'openai' },
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('http://localhost:9931/v1/models');
    expect(init.method).toBe('GET');
  });

  it('tolerates a base URL that already ends with /models', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [{ id: 'm' }] }));
    await findModelsFromBaseURL('http://localhost:9931/v1/models', { fetchImpl });
    expect(fetchImpl.mock.calls[0][0]).toBe('http://localhost:9931/v1/models');
  });

  it('sends a literal API key as a Bearer token on the original origin', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));
    await findModelsFromBaseURL('http://localhost:9931/v1', { apiKey: 'sk-secret', fetchImpl });
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer sk-secret');
  });

  it('resolves {env:VAR} from the server environment', async () => {
    process.env.PICHAMBER_TEST_FIND_MODELS_KEY = 'sk-from-env';
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));
    await findModelsFromBaseURL('http://localhost:9931/v1', { apiKey: '{env:PICHAMBER_TEST_FIND_MODELS_KEY}', fetchImpl });
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer sk-from-env');
  });

  it('fails fast when the env reference is unset', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));
    await expect(
      findModelsFromBaseURL('http://localhost:9931/v1', { apiKey: '{env:PICHAMBER_TEST_FIND_MODELS_KEY}', fetchImpl }),
    ).rejects.toMatchObject({ code: FIND_MODELS_CODES.ENV_KEY_UNSET });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('sends no Authorization header for an unset or empty key', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));
    await findModelsFromBaseURL('http://localhost:9931/v1', { apiKey: '   ', fetchImpl });
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('reports an unreachable server', async () => {
    const fetchImpl = vi.fn(async () => { throw new Error('ECONNREFUSED'); });
    await expect(findModelsFromBaseURL('http://localhost:9931/v1', { fetchImpl }))
      .rejects.toMatchObject({ code: FIND_MODELS_CODES.UPSTREAM_UNREACHABLE });
  });

  it('reports a non-2xx upstream answer with its status', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'unauthorized' }, 401));
    const error = await findModelsFromBaseURL('http://localhost:9931/v1', { fetchImpl }).catch((e) => e);
    expect(error).toBeInstanceOf(FindModelsError);
    expect(error.code).toBe(FIND_MODELS_CODES.UPSTREAM_ERROR);
    expect(error.status).toBe(401);
  });

  it('reports a malformed response body', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new Error('not json'); } }));
    await expect(findModelsFromBaseURL('http://localhost:9931/v1', { fetchImpl }))
      .rejects.toMatchObject({ code: FIND_MODELS_CODES.UPSTREAM_BAD_RESPONSE });

    const fetchImpl2 = vi.fn(async () => jsonResponse({ models: [] }));
    await expect(findModelsFromBaseURL('http://localhost:9931/v1', { fetchImpl: fetchImpl2 }))
      .rejects.toMatchObject({ code: FIND_MODELS_CODES.UPSTREAM_BAD_RESPONSE });
  });

  it('drops the credential when a redirect crosses origin', async () => {
    const redirect = jsonResponse(null, 302, { location: 'http://other.example/v1/models' });
    const fetchImpl = vi.fn(async (url) => (url === 'http://localhost:9931/v1/models' ? redirect : jsonResponse({ data: [] })));
    await findModelsFromBaseURL('http://localhost:9931/v1', { apiKey: 'sk-secret', fetchImpl });
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer sk-secret');
    expect(fetchImpl.mock.calls[1][1].headers.Authorization).toBeUndefined();
    expect(fetchImpl.mock.calls[1][0]).toBe('http://other.example/v1/models');
  });

  it('keeps the credential on a same-origin redirect', async () => {
    const redirect = jsonResponse(null, 301, { location: '/v1/models-list' });
    const fetchImpl = vi.fn(async (url) => (url === 'http://localhost:9931/v1/models' ? redirect : jsonResponse({ data: [] })));
    await findModelsFromBaseURL('http://localhost:9931/v1', { apiKey: 'sk-secret', fetchImpl });
    expect(fetchImpl.mock.calls[1][0]).toBe('http://localhost:9931/v1/models-list');
    expect(fetchImpl.mock.calls[1][1].headers.Authorization).toBe('Bearer sk-secret');
  });

  it('caps the model list and skips entries without a usable id', async () => {
    const data = [
      ...Array.from({ length: 110 }, (_, index) => ({ id: `m-${index}` })),
      { id: '' },
      { noId: true },
      'garbage',
    ];
    const fetchImpl = vi.fn(async () => jsonResponse({ data }));
    const result = await findModelsFromBaseURL('http://localhost:9931/v1', { fetchImpl });
    expect(result.models).toHaveLength(100);
    expect(result.models[0].id).toBe('m-0');
  });
});
