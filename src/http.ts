export type FetchLike = (url: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
}>;

export class EspnApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly url: string,
    readonly body?: string,
  ) {
    super(message);
    this.name = 'EspnApiError';
  }
}

/** ESPN answers HTTP 200 with `{}` for unknown teams / unsupported sub-resources. */
export class EspnEmptyResponseError extends EspnApiError {
  constructor(url: string) {
    super(`ESPN returned an empty object (unknown id or unsupported resource): ${url}`, 200, url, '{}');
    this.name = 'EspnEmptyResponseError';
  }
}

export interface ClientOptions {
  /** Custom fetch (defaults to global fetch, Node >= 18). */
  fetch?: FetchLike;
  /** Per-request timeout in ms. Default 15000. */
  timeoutMs?: number;
  /** Retries on 5xx / network errors. Default 2. */
  retries?: number;
}

export class Http {
  private readonly fetchFn: FetchLike;
  private readonly timeoutMs: number;
  private readonly retries: number;

  constructor(opts: ClientOptions = {}) {
    this.fetchFn = opts.fetch ?? ((globalThis as { fetch?: FetchLike }).fetch as FetchLike);
    if (!this.fetchFn) throw new Error('No fetch implementation available; pass options.fetch');
    this.timeoutMs = opts.timeoutMs ?? 15_000;
    this.retries = opts.retries ?? 2;
  }

  async getJson<T>(url: string, opts: { rejectEmpty?: boolean } = {}): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), this.timeoutMs);
      try {
        const res = await this.fetchFn(url, { signal: ctl.signal, headers: { accept: 'application/json' } });
        const body = await res.text();
        if (!res.ok) {
          const err = new EspnApiError(`ESPN API ${res.status} for ${url}`, res.status, url, body.slice(0, 500));
          if (res.status >= 500) {
            lastErr = err;
            continue;
          }
          throw err;
        }
        let data: unknown;
        try {
          data = JSON.parse(body);
        } catch {
          throw new EspnApiError(`Non-JSON response from ${url}`, res.status, url, body.slice(0, 200));
        }
        if (opts.rejectEmpty && data && typeof data === 'object' && Object.keys(data).length === 0) {
          throw new EspnEmptyResponseError(url);
        }
        return data as T;
      } catch (e) {
        if (e instanceof EspnApiError && e.status < 500) throw e;
        lastErr = e;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr;
  }
}

export function qs(params: Record<string, string | number | boolean | undefined>): string {
  const p = Object.entries(params).filter(([, v]) => v !== undefined) as [string, string | number | boolean][];
  return p.length ? '?' + p.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&') : '';
}
