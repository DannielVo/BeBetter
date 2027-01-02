export type TokenGetter = () => Promise<string | null>;

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const rawBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!rawBaseUrl) {
    throw new ApiError("Backend API base URL is not configured.");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawBaseUrl);
  } catch {
    throw new ApiError("Backend API base URL is invalid.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ApiError("Backend API base URL must use HTTP or HTTPS.");
  }

  if (parsed.username || parsed.password) {
    throw new ApiError("Backend API base URL must not contain credentials.");
  }

  return rawBaseUrl.replace(/\/+$/, "");
}

function buildBackendUrl(endpoint: string): string {
  const trimmed = endpoint.trim();
  if (!trimmed) {
    throw new ApiError("API endpoint path must not be empty.");
  }

  if (
    trimmed.startsWith("//") ||
    trimmed.includes("://") ||
    trimmed.includes("\\") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    throw new ApiError(
      "Authenticated requests only accept relative backend endpoint paths.",
    );
  }

  const baseUrl = getApiBaseUrl();
  const baseParsed = new URL(baseUrl);
  const basePathPrefix = baseParsed.pathname.replace(/\/+$/, "");
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const candidateUrl = new URL(`${baseUrl}${normalizedPath}`);

  if (candidateUrl.origin !== baseParsed.origin) {
    throw new ApiError("Authenticated requests cannot target external origins.");
  }

  if (
    basePathPrefix &&
    candidateUrl.pathname !== basePathPrefix &&
    !candidateUrl.pathname.startsWith(`${basePathPrefix}/`)
  ) {
    throw new ApiError(
      "Authenticated requests must stay within the configured API base path.",
    );
  }

  return candidateUrl.toString();
}

export async function fetchWithAuth(
  endpoint: string,
  getToken: TokenGetter,
  init?: RequestInit,
): Promise<Response> {
  const requestUrl = buildBackendUrl(endpoint);
  const rawToken = await getToken();
  const token = rawToken?.trim();

  if (!token) {
    throw new ApiError("Authentication token is unavailable.", 401);
  }

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(requestUrl, {
      ...init,
      headers,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("Unable to reach the backend service.");
  }

  if (!response.ok) {
    throw new ApiError(
      `Request failed with status ${response.status}.`,
      response.status,
    );
  }

  return response;
}
