// Small fetch wrapper. The session lives in an HTTP-only cookie, so requests just include credentials.
export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.code = body?.code;
    this.fields = body?.fields || {};
  }
}

export async function api(path, { method = 'GET', body, form, signal } = {}) {
  const opts = { method, credentials: 'same-origin', signal, headers: {} };
  if (form) opts.body = form;
  else if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers['Content-Type'] = 'application/json';
  }
  let res;
  try {
    res = await fetch(`/api${path}`, opts);
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError("Can't reach MoveOut. Check your connection and try again.", 0);
  }
  // A request cancelled while its body is read must stay cancelled, not turn into an empty success.
  const data = await res.json().catch((err) => { if (err.name === 'AbortError') throw err; return {}; });
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong. Try again.', res.status, data);
  return data;
}

export const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
