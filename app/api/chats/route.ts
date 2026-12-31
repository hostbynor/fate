import { NextRequest } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import { chatMessages } from '../../../src/db/schema.ts';
import { requireAuthenticatedUser } from '../../../src/lib/auth-server.ts';

export interface ChatSessionSummary {
  sessionId: string;
  title: string;
  systems: string[];
  messageCount: number;
  updatedAt: string;
}

export async function GET(req: NextRequest) {
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json(
      { error: 'Vui lòng đăng nhập để xem lịch sử hội thoại.' },
      { status: 401 },
    );
  }

  try {
    const rows = await db
      .select({
        id: chatMessages.id,
        sessionId: chatMessages.sessionId,
        system: chatMessages.system,
        role: chatMessages.role,
        content: chatMessages.content,
        createdAt: chatMessages.createdAt,
      })
      .from(chatMessages)
      .where(eq(chatMessages.userId, user.id))
      .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
      .limit(1000);

    const grouped = new Map<
      string,
      {
        sessionId: string;
        firstUserContent: string | null;
        systems: Set<string>;
        messageCount: number;
        updatedAt: Date;
      }
    >();

    for (const row of rows) {
      let entry = grouped.get(row.sessionId);
      if (!entry) {
        if (grouped.size >= 50) continue;
        entry = {
          sessionId: row.sessionId,
          firstUserContent: null,
          systems: new Set<string>(),
          messageCount: 0,
          updatedAt: row.createdAt,
        };
        grouped.set(row.sessionId, entry);
      }

      entry.messageCount += 1;
      entry.systems.add(row.system);
      if (row.role === 'user' && row.content.trim()) {
        // Because rows are DESC, overwriting keeps the earliest user message as title
        entry.firstUserContent = row.content.trim();
      }
    }

    const sessions: ChatSessionSummary[] = Array.from(grouped.values()).map((entry) => {
      const rawTitle = entry.firstUserContent || 'Hội thoại Minh Kính';
      const title = rawTitle.length > 80 ? `${rawTitle.slice(0, 77)}...` : rawTitle;
      return {
        sessionId: entry.sessionId,
        title,
        systems: Array.from(entry.systems),
        messageCount: entry.messageCount,
        updatedAt: entry.updatedAt.toISOString(),
      };
    });

    return Response.json({ sessions });
  } catch (err) {
    console.error('Failed to list chat sessions:', err);
    return Response.json({ error: 'Unable to load chat history.' }, { status: 500 });
  }
}
