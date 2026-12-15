import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_ROOT, apiFetch, parseCsvResponse, resolveApiRoot } from '../src/lib/api.js';

describe('client API URL resolution and CSV export handling', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('targets https://formx-api.onrender.com/api in production when VITE_API_URL is unset', () => {
    expect(resolveApiRoot({ PROD: true })).toBe('https://formx-api.onrender.com/api');
    expect(resolveApiRoot({ PROD: true, VITE_API_URL: '' })).toBe('https://formx-api.onrender.com/api');
    expect(resolveApiRoot({ PROD: true, VITE_API_URL: '/' })).toBe('https://formx-api.onrender.com/api');
  });

  it('normalizes configured VITE_API_URL values and keeps /api in development', () => {
    expect(resolveApiRoot({ PROD: true, VITE_API_URL: 'https://formx-api.onrender.com/' })).toBe(
      'https://formx-api.onrender.com/api'
    );
    expect(resolveApiRoot({ PROD: true, VITE_API_URL: 'https://formx-api.onrender.com/api' })).toBe(
      'https://formx-api.onrender.com/api'
    );
    expect(resolveApiRoot({ PROD: false })).toBe('/api');
  });

  it('attaches Bearer token and calls API_ROOT in apiFetch', async () => {
    const storage = new Map([['formx_token', 'jwt-token-123']]);
    vi.stubGlobal('localStorage', {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key)
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/forms/abc123/responses/export');

    expect(fetchMock).toHaveBeenCalledWith(`${API_ROOT}/forms/abc123/responses/export`, {
      headers: { Authorization: 'Bearer jwt-token-123' }
    });
  });

  it('returns a Blob and filename for valid text/csv responses', async () => {
    const csvBody = '"Submitted At","Name"\r\n"2026-12-10T00:00:00.000Z","Ada"\r\n';
    const response = new Response(csvBody, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="form-abc-responses.csv"'
      }
    });

    const { blob, filename } = await parseCsvResponse(response, 'fallback.csv');

    expect(filename).toBe('form-abc-responses.csv');
    expect(blob).toBeInstanceOf(Blob);
    expect(await blob.text()).toBe(csvBody);
  });

  it('rejects HTML responses even with 200 OK so index.html is never saved as .csv', async () => {
    const html = '<!doctype html><html lang="en"><head></head><body>FormX</body></html>';
    const response = new Response(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });

    await expect(parseCsvResponse(response, 'form-abc-responses.csv')).rejects.toThrow(
      'Export failed: server did not return CSV data.'
    );
  });

  it('surfaces JSON error messages and rejects non-2xx HTML error pages', async () => {
    const jsonError = new Response(JSON.stringify({ error: 'Form not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
    await expect(parseCsvResponse(jsonError)).rejects.toMatchObject({
      message: 'Form not found',
      status: 404
    });

    const htmlError = new Response('<html><body>502 Bad Gateway</body></html>', {
      status: 502,
      headers: { 'Content-Type': 'text/html' }
    });
    await expect(parseCsvResponse(htmlError)).rejects.toMatchObject({
      message: 'Request failed (502)',
      status: 502
    });
  });
});
