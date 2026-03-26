/**
 * API PROXY — low-level fetch wrapper
 *
 * Returns a single callable function `(path, options) => Promise<Response>`.
 * This thin abstraction handles:
 *   • base path construction          — no hardcoded URLs in adapter code
 *   • auth header injection           — token read once, not per call-site
 *   • non-2xx → typed error           — adapters never inspect response.ok
 *
 * The proxy has zero knowledge of domain types or query keys.
 * Adapters receive it as a plain function argument — no React, no context.
 */

export class ApiProxyError extends Error {
  readonly status: number;
  readonly statusText: string;

  constructor(response: Response) {
    super(`API ${response.status} ${response.statusText} — ${response.url}`);
    this.name = "ApiProxyError";
    this.status = response.status;
    this.statusText = response.statusText;
  }
}

type ProxyOptions = RequestInit & { params?: URLSearchParams };

export type ApiProxy = (
  path: string,
  options?: ProxyOptions
) => Promise<Response>;

export function createApiProxy({
  basePath = "",
}: { basePath?: string } = {}): ApiProxy {
  return async (path, { params, ...options } = {}) => {
    // Resolve URL — supports absolute paths passthrough
    const base = basePath.replace(/\/$/, "");
    const url =
      path.startsWith("http") ? path
      : `${base}/${path}`.replace(/([^:])\/+/g, "$1/");

    const fullUrl = params ? `${url}?${params}` : url;

    // Inject auth header if a token exists
    const headers = new Headers(options.headers);
    const token = localStorage.getItem("auth_token");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const response = await fetch(fullUrl, { ...options, headers });

    if (!response.ok) throw new ApiProxyError(response);
    return response;
  };
}
