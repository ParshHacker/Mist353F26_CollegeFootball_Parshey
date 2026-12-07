// Every API call goes through apiRequest().
// The API base URL is always the FastAPI server on localhost:8000 (started with uvicorn).
// The browser calls it directly; main_apis.py allows this page's origin with CORS.
const API_BASE = 'http://localhost:8000';

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

// FastAPI reads every parameter of these endpoints from the query string (even on POST),
// so parameters always go in the URL, never in a JSON body.
export async function apiRequest(method, path, params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') {
      query.append(key, String(value));
    }
  }
  const queryString = query.toString();
  const url = `${API_BASE}${path}${queryString ? `?${queryString}` : ''}`;

  let response;
  try {
    response = await fetch(url, { method, headers: { Accept: 'application/json' } });
  } catch {
    throw new ApiError("Can't reach the API. Is FastAPI running on localhost:8000?", 0);
  }

  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  if (!response.ok) {
    throw new ApiError(errorMessage(body, response.status), response.status, body);
  }
  return body;
}

function errorMessage(body, status) {
  // Errors from the stored procedures: {"detail": "Invalid email or password."}
  if (body && typeof body.detail === 'string') return body.detail;

  // FastAPI validation errors (422): {"detail": [{"loc": [...], "msg": "..."}]}
  if (body && Array.isArray(body.detail)) {
    return body.detail.map((d) => `${d.loc?.at(-1) ?? 'value'}: ${d.msg}`).join('; ');
  }

  if (status >= 500) {
    return 'The API ran into a problem. Check the uvicorn window for the error.';
  }
  return `Something went wrong (HTTP ${status}).`;
}

export const get = (path, params) => apiRequest('GET', path, params);
export const post = (path, params) => apiRequest('POST', path, params);
