'use client';

export interface SessionUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: 'user' | 'admin';
  preferredLang: 'vi' | 'en';
  readingMode: 'psychology' | 'academic';
}

export type AuthMode = 'loading' | 'oidc' | 'local';

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, {
    ...init,
    credentials: 'include',
    headers,
  });
}

export async function fetchAuthMode(): Promise<'oidc' | 'local'> {
  try {
    const res = await fetch('/api/auth/config', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return 'local';
    const data = (await res.json()) as { mode?: string };
    return data.mode === 'oidc' ? 'oidc' : 'local';
  } catch {
    return 'local';
  }
}

export async function fetchCurrentSession(): Promise<SessionUser | null> {
  const res = await authFetch('/api/me', { cache: 'no-store' });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    authenticated?: boolean;
    id?: number;
    uid?: string;
    email?: string;
    displayName?: string | null;
    role?: 'user' | 'admin';
    preferredLang?: 'vi' | 'en';
    readingMode?: 'psychology' | 'academic';
  };
  if (!data.authenticated || !data.id || !data.email || !data.uid) {
    return null;
  }
  return {
    id: data.id,
    uid: data.uid,
    email: data.email,
    displayName: data.displayName ?? null,
    role: data.role === 'admin' ? 'admin' : 'user',
    preferredLang: data.preferredLang === 'en' ? 'en' : 'vi',
    readingMode: data.readingMode === 'academic' ? 'academic' : 'psychology',
  };
}

export async function loginWithEmail(payload: {
  email: string;
  password: string;
}): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const res = await authFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { user?: SessionUser; error?: string };
  if (!res.ok || !data.user) {
    return { ok: false, error: data.error || 'Đăng nhập thất bại.' };
  }
  return { ok: true, user: data.user };
}

export async function registerWithEmail(payload: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const res = await authFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { user?: SessionUser; error?: string };
  if (!res.ok || !data.user) {
    return { ok: false, error: data.error || 'Đăng ký thất bại.' };
  }
  return { ok: true, user: data.user };
}

export async function logoutSession(): Promise<{ logoutUrl?: string }> {
  const res = await authFetch('/api/auth/logout', { method: 'POST' });
  const data = (await res.json().catch(() => ({}))) as { logoutUrl?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to sign out.');
  }
  return { logoutUrl: data.logoutUrl };
}

export function startOidcPopupLogin(
  returnTo = window.location.pathname,
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    const loginUrl = `/api/auth/oidc/login?popup=1&returnTo=${encodeURIComponent(returnTo || '/')}`;
    const w = 460;
    const h = 640;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
    const popup = window.open(
      loginUrl,
      'hostbynor_sso_popup',
      `width=${w},height=${h},left=${left},top=${top},popup=yes,resizable=yes,scrollbars=yes`,
    );

    if (!popup) {
      window.location.assign(`/api/auth/oidc/login?returnTo=${encodeURIComponent(returnTo || '/')}`);
      resolve({ ok: false });
      return;
    }

    let settled = false;
    let bc: BroadcastChannel | null = null;
    let pollId: number | null = null;
    let closeCheckTimer: number | null = null;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      if (bc) {
        try {
          bc.close();
        } catch {}
        bc = null;
      }
      if (pollId !== null) {
        window.clearInterval(pollId);
        pollId = null;
      }
      if (closeCheckTimer !== null) {
        window.clearTimeout(closeCheckTimer);
        closeCheckTimer = null;
      }
    };

    const finish = (result: { ok: boolean; error?: string }) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const handlePayload = (data: unknown) => {
      if (!data || typeof data !== 'object') return;
      const type = (data as { type?: string }).type;
      if (type === 'hostbynor-sso-success') {
        finish({ ok: true });
      } else if (type === 'hostbynor-sso-error') {
        const err = (data as { error?: unknown }).error;
        finish({ ok: false, error: typeof err === 'string' && err ? err : 'sso_failed' });
      }
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      handlePayload(e.data);
    };

    window.addEventListener('message', onMessage);

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('hostbynor-sso');
        bc.onmessage = (e) => handlePayload(e.data);
      }
    } catch {}

    pollId = window.setInterval(() => {
      if (popup.closed) {
        if (pollId !== null) {
          window.clearInterval(pollId);
          pollId = null;
        }
        closeCheckTimer = window.setTimeout(() => {
          void fetchCurrentSession()
            .then((user) => {
              finish(user ? { ok: true } : { ok: false });
            })
            .catch(() => {
              finish({ ok: false });
            });
        }, 250);
      }
    }, 400);
  });
}
