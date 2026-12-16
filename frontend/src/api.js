const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      'Cannot reach the API. Make sure the Spring Boot backend is running on port 8080.',
      0,
    );
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null
      ? payload.error || payload.message || 'The request could not be completed.'
      : payload || `Request failed (${response.status}).`;
    const fieldErrors = payload?.fieldErrors
      ? Object.entries(payload.fieldErrors).map(([field, reason]) => `${field}: ${reason}`).join(' ')
      : '';
    throw new ApiError(fieldErrors ? `${message} ${fieldErrors}` : message, response.status, payload);
  }

  return payload;
}

export function pageContent(page) {
  if (Array.isArray(page)) return page;
  return Array.isArray(page?.content) ? page.content : [];
}

export async function fetchAllPages(path, token, size = 100, sort = 'createdAt,desc') {
  const query = new URLSearchParams({ page: '0', size: String(size), sort });
  const firstPage = await apiRequest(`${path}?${query}`, { token });
  if (Array.isArray(firstPage)) return firstPage;

  const pages = [firstPage];
  const totalPages = Number(firstPage?.totalPages) || 1;
  const remaining = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => {
      const pageQuery = new URLSearchParams({
        page: String(index + 1),
        size: String(size),
        sort,
      });
      return apiRequest(`${path}?${pageQuery}`, { token });
    }),
  );
  pages.push(...remaining);
  return pages.flatMap(pageContent);
}
