let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export async function apiFetch(path, options = {}) {
  const { body, headers, skipAuthRedirect, ...rest } = options;
  const config = {
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...rest
  };

  let res;
  try {
    res = await fetch(path, config);
  } catch {
    const err = new Error('Unable to connect to the server. Make sure the backend is running (npm run server).');
    err.status = 0;
    throw err;
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (res.status === 401 && !skipAuthRedirect && typeof onUnauthorizedHandler === 'function') {
    onUnauthorizedHandler();
  }

  if (!res.ok) {
    const err = new Error(data?.message || data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.error;
    err.data = data;
    throw err;
  }

  return data;
}
