import { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '../../../../../src/db/index.ts';
import { sessions, users } from '../../../../../src/db/schema.ts';
import {
  isClusterInternalBackchannelRequest,
  isOidcEnabled,
  verifyBackchannelLogoutToken,
} from '../../../../../src/lib/oidc.ts';

export async function POST(req: NextRequest) {
  if (!isOidcEnabled()) {
    return Response.json({ error: 'OIDC SSO is not enabled.' }, { status: 404 });
  }

  if (!isClusterInternalBackchannelRequest(req)) {
    return Response.json(
      { error: 'Forbidden: backchannel-logout is restricted to internal K3s traffic.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const rawBody = await req.text();
    const params = new URLSearchParams(rawBody);
    const logoutToken = (params.get('logout_token') || '').trim();
    if (!logoutToken) {
      return Response.json(
        { error: 'Missing logout_token.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const claims = await verifyBackchannelLogoutToken(logoutToken);

    if (claims.sid) {
      await db.delete(sessions).where(eq(sessions.oidcSid, claims.sid));
    } else if (claims.sub) {
      const [userRow] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.oidcSub, claims.sub))
        .limit(1);
      if (userRow) {
        await db.delete(sessions).where(eq(sessions.userId, userRow.id));
      }
    }

    return new Response(null, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    console.error('Backchannel logout verification failed:', err);
    return Response.json(
      { error: 'Invalid logout_token.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
