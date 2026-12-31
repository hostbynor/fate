import { isOidcEnabled } from '../../../../src/lib/oidc.ts';

export async function GET() {
  return Response.json(
    { mode: isOidcEnabled() ? 'oidc' : 'local' },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
