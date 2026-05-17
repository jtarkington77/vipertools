// Shared client for the self-hosted network-utils-ws backend, reverse-proxied
// same-origin at /api/network (see nginx.conf). Used by Phase 2 Network tools.

export async function networkApi<T = any>(
  path: string,
  params: Record<string, string | number | boolean | undefined | null> = {},
): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      qs.append(k, String(v));
    }
  }

  let res: Response;
  try {
    res = await fetch(`/api/network${path}?${qs.toString()}`);
  }
  catch (e: any) {
    throw new Error(`Could not reach the network backend at /api/network${path}. ${e?.message ?? e}`);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const j: any = await res.json();
      detail = typeof j?.detail === 'string' ? j.detail : JSON.stringify(j?.detail ?? j);
    }
    catch {
      detail = await res.text().catch(() => '');
    }

    if (res.status === 404) {
      throw new Error(
        `The backend endpoint "${path}" is not available in the current network-utils-ws build (HTTP 404). `
        + `This feature requires a backend that exposes ${path}.`,
      );
    }
    throw new Error(`Backend error ${res.status} ${res.statusText}${detail ? ` — ${detail}` : ''}`);
  }

  return res.json() as Promise<T>;
}
