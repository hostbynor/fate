import React from 'react';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { MinhKinhWorkspace } from '../../src/components/MinhKinhWorkspace.tsx';
import {
  getAuthenticatedUserByRawToken,
  SESSION_COOKIE_NAME,
} from '../../src/lib/auth-server.ts';
import { normalizeAppPath } from '../../src/lib/routes.ts';

export const dynamic = 'force-dynamic';

export default async function AppCatchAllPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const rawPath = slug && slug.length > 0 ? `/${slug.join('/')}` : '/';
  const resolved = normalizeAppPath(rawPath);

  if (!resolved) {
    notFound();
  }

  if (resolved === '/admin') {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const user = await getAuthenticatedUserByRawToken(rawToken);
    if (!user || user.role !== 'admin') {
      notFound();
    }
  }

  return <MinhKinhWorkspace initialPath={resolved} />;
}
