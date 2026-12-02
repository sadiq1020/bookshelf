const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function apiFetch(path, options = {}) {
  const { body, headers, ...rest } = options;

  const config = {
    cache: "no-store",
    ...rest,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, config);
  } catch {
    const networkError = new Error("Cannot reach the server. Is it running?");
    networkError.status = 0;
    networkError.details = null;
    throw networkError;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    // Match all server error shapes:
    // - { message } (409 duplicate key, global error handler)
    // - { error } (400 / 404 controller responses)
    // - { errors: [...] } (400 validation errors)
    // - { error: "Validation failed.", details: [...] } (400 bulk validation)
    const message =
      data?.message ||
      data?.error ||
      (Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors.join(" ")
        : null) ||
      res.statusText ||
      "Request failed.";

    const details = data?.details || data?.errors || null;

    const err = new Error(message);
    err.status = res.status;
    err.details = details;
    throw err;
  }

  return data;
}
