import { NextRequest } from 'next/server';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../../../src/db/index.ts';
import { chatMessages } from '../../../../src/db/schema.ts';
import {
  requireAuthenticatedUser,
  verifySameOriginMutation,
} from '../../../../src/lib/auth-server.ts';

const SESSION_ID_RE = /^[a-zA-Z0-9_-]{4,120}$/;

function parseSessionId(raw: string): string | null {
  const trimmed = raw.trim();
  return SESSION_ID_RE.test(trimmed) ? trimmed : null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json(
      { error: 'Vui lòng đăng nhập để xem lịch sử hội thoại.' },
      { status: 401 },
    );
  }

  const { sessionId: rawSessionId } = await context.params;
  const sessionId = parseSessionId(rawSessionId);
  if (!sessionId) {
    return Response.json({ error: 'Invalid sessionId format.' }, { status: 400 });
  }

  try {
    const messages = await db
      .select({
        id: chatMessages.id,
        sessionId: chatMessages.sessionId,
        system: chatMessages.system,
        role: chatMessages.role,
        content: chatMessages.content,
        citationsJson: chatMessages.citationsJson,
        createdAt: chatMessages.createdAt,
      })
      .from(chatMessages)
      .where(
        and(eq(chatMessages.userId, user.id), eq(chatMessages.sessionId, sessionId)),
      )
      .orderBy(asc(chatMessages.id));

    return Response.json({ sessionId, messages });
  } catch (err) {
    console.error('Failed to load chat session:', err);
    return Response.json({ error: 'Unable to load conversation.' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> },
) {
  if (!verifySameOriginMutation(req)) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json(
      { error: 'Vui lòng đăng nhập để xóa hội thoại.' },
      { status: 401 },
    );
  }

  const { sessionId: rawSessionId } = await context.params;
  const sessionId = parseSessionId(rawSessionId);
  if (!sessionId) {
    return Response.json({ error: 'Invalid sessionId format.' }, { status: 400 });
  }

  try {
    await db
      .delete(chatMessages)
      .where(
        and(eq(chatMessages.userId, user.id), eq(chatMessages.sessionId, sessionId)),
      );

    return Response.json({ deleted: true, sessionId });
  } catch (err) {
    console.error('Failed to delete chat session:', err);
    return Response.json({ error: 'Unable to delete conversation.' }, { status: 500 });
  }
}
