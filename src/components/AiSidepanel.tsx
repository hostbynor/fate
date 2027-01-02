'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  BookMarked,
  ChevronDown,
  ChevronRight,
  History,
  Loader2,
  LogIn,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { useAssistant } from './AssistantContext.tsx';
import { authFetch } from '../lib/auth-client.ts';
import type { SystemKey } from '../engines/types.ts';

interface CitationItem {
  id?: number;
  slug: string;
  system?: string;
  school?: string;
  sourceBook: string;
  chapter: string;
  titleVi: string;
  titleEn: string;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant' | 'divider';
  content: string;
  citations?: CitationItem[];
  system?: SystemKey;
}

interface ChatSessionSummary {
  sessionId: string;
  title: string;
  systems: string[];
  messageCount: number;
  updatedAt: string;
}

const SYSTEM_SHORT_LABELS: Record<SystemKey, { vi: string; en: string }> = {
  tu_vi: { vi: 'Tử Vi', en: 'Zi Wei' },
  bat_tu: { vi: 'Bát Tự', en: 'BaZi' },
  western: { vi: 'Bản Đồ Sao', en: 'Natal Chart' },
  zodiac: { vi: 'Hoàng Đạo', en: 'Zodiac' },
  tarot: { vi: 'Tarot', en: 'Tarot' },
  cross_system: { vi: 'Song Hệ', en: 'Cross-System' },
};

const INLINE_SOURCE_TAG_RE = /\s*\[(?:nguồn|source)\s*\d+(?:\s*[,;&–-]\s*(?:(?:nguồn|source)\s*)?\d+)*\]/gi;

function cleanDisplayContent(text: string): string {
  return text
    .replace(INLINE_SOURCE_TAG_RE, '')
    .replace(/[ \t]+([.,;:!?])/g, '$1');
}

const COMPOSING_PHASES_VI = [
  'Đang đọc lá số...',
  'Đang đối chiếu...',
  'Đang soạn câu trả lời...',
];

const COMPOSING_PHASES_EN = [
  'Reading your chart...',
  'Cross-referencing...',
  'Composing response...',
];

export function AiSidepanel() {
  const { lang, readingMode, setReadingMode, currentUser, authStatus, authMode, openAuthModal } =
    useAppContext();
  const {
    isOpen,
    setIsOpen,
    panelWidth,
    setPanelWidth,
    activeSystem,
    contextsBySystem,
    attachedSystems,
    toggleAttachedSystem,
    pendingPrompt,
    clearPendingPrompt,
  } = useAssistant();

  const [showHistory, setShowHistory] = useState(false);
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingTurnId, setStreamingTurnId] = useState<string | null>(null);
  const [composingPhaseIdx, setComposingPhaseIdx] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expandedCitations, setExpandedCitations] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isStreaming) return;
    const timer = window.setInterval(() => {
      setComposingPhaseIdx((prev) => (prev + 1) % COMPOSING_PHASES_VI.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [isStreaming]);

  const lastDividerSystemRef = useRef<SystemKey | null>(null);
  const lastUserIdRef = useRef<number | null | undefined>(currentUser?.id);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const isResizingRef = useRef(false);

  // Account-switch / logout isolation: clear prior account's turns & sessions immediately
  useEffect(() => {
    const nextUserId = currentUser?.id ?? null;
    if (lastUserIdRef.current !== nextUserId) {
      lastUserIdRef.current = nextUserId;
      const id = window.setTimeout(() => {
        setTurns([]);
        setActiveSessionId(null);
        setSessions([]);
        setShowHistory(false);
        setErrorMsg(null);
        setStatusNotice(null);
        lastDividerSystemRef.current = null;
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [currentUser?.id]);

  const primaryContext = useMemo(() => {
    if (activeSystem && contextsBySystem[activeSystem]) {
      return contextsBySystem[activeSystem]!;
    }
    const firstKey = attachedSystems.find((s) => contextsBySystem[s]);
    return firstKey ? contextsBySystem[firstKey]! : null;
  }, [activeSystem, attachedSystems, contextsBySystem]);

  const availableSystems = useMemo(() => {
    return (Object.keys(contextsBySystem) as SystemKey[]).filter((s) => Boolean(contextsBySystem[s]));
  }, [contextsBySystem]);

  // Insert subtle divider pill when switching tabs mid-conversation
  useEffect(() => {
    if (!activeSystem || !contextsBySystem[activeSystem]) return;
    if (
      turns.length > 0 &&
      lastDividerSystemRef.current &&
      lastDividerSystemRef.current !== activeSystem
    ) {
      const ctx = contextsBySystem[activeSystem]!;
      setTurns((prev) => [
        ...prev,
        {
          id: `div-${Date.now()}`,
          role: 'divider',
          content: lang === 'vi' ? ctx.labelVi : ctx.labelEn,
          system: activeSystem,
        },
      ]);
    }
    lastDividerSystemRef.current = activeSystem;
  }, [activeSystem, contextsBySystem, lang, turns.length]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, isStreaming]);

  const loadSessions = useCallback(async () => {
    if (!currentUser) return;
    setLoadingSessions(true);
    try {
      const res = await authFetch('/api/chats');
      if (res.ok) {
        const data = (await res.json()) as { sessions?: ChatSessionSummary[] };
        setSessions(data.sessions ?? []);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingSessions(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!showHistory || !currentUser) return;
    const id = window.setTimeout(() => {
      void loadSessions();
    }, 0);
    return () => window.clearTimeout(id);
  }, [showHistory, currentUser, loadSessions]);

  const handleLoadThread = async (sessionId: string) => {
    try {
      const res = await authFetch(`/api/chats/${encodeURIComponent(sessionId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        sessionId: string;
        messages: Array<{
          id: number;
          role: 'user' | 'assistant';
          content: string;
          citationsJson?: CitationItem[];
          system?: SystemKey;
        }>;
      };
      setActiveSessionId(data.sessionId);
      setTurns(
        (data.messages ?? []).map((m) => ({
          id: `db-${m.id}`,
          role: m.role,
          content: m.content,
          citations: Array.isArray(m.citationsJson) ? m.citationsJson : [],
          system: m.system,
        })),
      );
      setShowHistory(false);
      setErrorMsg(null);
    } catch {
      // Ignore
    }
  };

  const handleDeleteThread = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await authFetch(`/api/chats/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
        if (activeSessionId === sessionId) {
          setActiveSessionId(null);
          setTurns([]);
        }
      }
    } catch {
      // Ignore
    }
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setTurns([]);
    setShowHistory(false);
    setErrorMsg(null);
    setStatusNotice(null);
  };

  const sendMessage = useCallback(
    async (rawText?: string) => {
      if (!currentUser || isStreaming) return;
      const text = (rawText !== undefined ? rawText : input).trim();
      if (!text && !primaryContext) return;

      const userDisplay =
        text ||
        (lang === 'vi'
          ? `Luận giải tổng quan về ${primaryContext?.labelVi ?? 'lá số hiện tại'}`
          : `Provide an overall reading for ${primaryContext?.labelEn ?? 'the current chart'}`);

      setShowHistory(false);
      setErrorMsg(null);
      setStatusNotice(null);
      setInput('');
      setIsStreaming(true);

      const historyPayload = turns
        .filter((t): t is ChatTurn & { role: 'user' | 'assistant' } => t.role !== 'divider')
        .slice(-16)
        .map((t) => ({ role: t.role, content: t.content }));

      const userTurnId = `u-${Date.now()}`;
      const assistantTurnId = `a-${Date.now() + 1}`;
      setComposingPhaseIdx(0);
      setStreamingTurnId(assistantTurnId);
      setTurns((prev) => [
        ...prev,
        { id: userTurnId, role: 'user', content: userDisplay },
        { id: assistantTurnId, role: 'assistant', content: '', citations: [] },
      ]);

      const attachedContexts = attachedSystems
        .filter((sys) => sys !== primaryContext?.system && contextsBySystem[sys])
        .slice(0, 5)
        .map((sys) => {
          const ctx = contextsBySystem[sys]!;
          return {
            system: ctx.system,
            label: lang === 'vi' ? ctx.labelVi : ctx.labelEn,
            school: ctx.school,
            chartSummary: ctx.chartSummary,
            entities: ctx.entities.slice(0, 20),
          };
        });

      let accumulated = '';
      try {
        const response = await authFetch('/api/reading', {
          method: 'POST',
          body: JSON.stringify({
            system: primaryContext?.system ?? 'cross_system',
            school: primaryContext?.school ?? 'default',
            lang,
            readingMode,
            deterministicSignature:
              primaryContext?.deterministicSignature ?? `general|${Date.now()}`,
            chartSummary:
              primaryContext?.chartSummary ??
              (lang === 'vi'
                ? 'Người dùng đặt câu hỏi chiêm nghiệm tổng quát.'
                : 'General contemplative inquiry.'),
            entities: primaryContext?.entities ?? [],
            question: text,
            history: historyPayload,
            attachedContexts,
            tier: text.length > 0 && text.length < 80 ? 'fast' : 'main',
            bypassCache: historyPayload.length > 0 || attachedContexts.length > 0,
            sessionId: activeSessionId ?? undefined,
          }),
        });

        if (!response.ok || !response.body) {
          const errData = await response.json().catch(() => ({ error: '' }));
          throw new Error(
            errData.error ||
              (lang === 'vi'
                ? 'Không thể kết nối Trợ lý Minh Kính lúc này.'
                : 'Unable to reach Minh Kính Assistant right now.'),
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const lines = frame.split('\n');
            let eventName = 'message';
            let dataLine = '';
            for (const line of lines) {
              if (line.startsWith('event:')) eventName = line.slice(6).trim();
              if (line.startsWith('data:')) dataLine += line.slice(5).trim();
            }
            if (!dataLine) continue;

            try {
              const payload = JSON.parse(dataLine);
              if (eventName === 'meta') {
                if (typeof payload.sessionId === 'string') {
                  setActiveSessionId(payload.sessionId);
                }
                if (Array.isArray(payload.citations)) {
                  setTurns((prev) =>
                    prev.map((t) =>
                      t.id === assistantTurnId ? { ...t, citations: payload.citations } : t,
                    ),
                  );
                }
              } else if (eventName === 'status') {
                setStatusNotice(payload.message ?? null);
              } else if (eventName === 'delta' && typeof payload.text === 'string') {
                setStatusNotice(null);
                accumulated += payload.text;
                setTurns((prev) =>
                  prev.map((t) =>
                    t.id === assistantTurnId ? { ...t, content: accumulated } : t,
                  ),
                );
              } else if (eventName === 'error') {
                setErrorMsg(
                  payload.message ||
                    (lang === 'vi' ? 'Đã có lỗi khi luận giải.' : 'An error occurred.'),
                );
                if (!accumulated) {
                  setTurns((prev) => prev.filter((t) => t.id !== assistantTurnId));
                }
              } else if (eventName === 'done') {
                if (typeof payload.sessionId === 'string') {
                  setActiveSessionId(payload.sessionId);
                }
              }
            } catch {
              // Ignore malformed frame
            }
          }
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : lang === 'vi'
              ? 'Không thể hoàn tất luận giải.'
              : 'Unable to complete reading.',
        );
        if (!accumulated) {
          setTurns((prev) => prev.filter((t) => t.id !== assistantTurnId));
        }
      } finally {
        setIsStreaming(false);
        setStreamingTurnId(null);
      }
    },
    [
      activeSessionId,
      attachedSystems,
      contextsBySystem,
      currentUser,
      input,
      isStreaming,
      lang,
      primaryContext,
      readingMode,
      turns,
    ],
  );

  // Auto-run pendingPrompt from view triggers when signed in
  useEffect(() => {
    if (!isOpen || !pendingPrompt || !currentUser || isStreaming) return;
    const prompt = pendingPrompt;
    const id = window.setTimeout(() => {
      clearPendingPrompt();
      void sendMessage(prompt);
    }, 0);
    return () => window.clearTimeout(id);
  }, [clearPendingPrompt, currentUser, isOpen, isStreaming, pendingPrompt, sendMessage]);

  // Drag resize handler for desktop left border
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizingRef.current = true;
    const startX = e.clientX;
    const startWidth = panelWidth;

    const onMove = (ev: MouseEvent) => {
      if (!isResizingRef.current) return;
      const delta = startX - ev.clientX;
      setPanelWidth(startWidth + delta);
    };
    const onUp = () => {
      isResizingRef.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (!isOpen) return null;

  const suggestions = primaryContext
    ? lang === 'vi'
      ? primaryContext.suggestedQuestionsVi
      : primaryContext.suggestedQuestionsEn
    : [];

  const panelInner = (
    <div className="flex flex-col h-full w-full min-w-0 overflow-hidden bg-surface text-ink">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-hairline shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold truncate">
            {lang === 'vi' ? 'Trợ lý Minh Kính' : 'Minh Kính Assistant'}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {currentUser && (
            <>
              <button
                type="button"
                onClick={handleNewChat}
                title={lang === 'vi' ? 'Hội thoại mới' : 'New chat'}
                aria-label={lang === 'vi' ? 'Hội thoại mới' : 'New chat'}
                className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-surface-elevated cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                title={lang === 'vi' ? 'Lịch sử chat' : 'Chat history'}
                aria-label={lang === 'vi' ? 'Lịch sử chat' : 'Chat history'}
                className={`p-1.5 rounded-md cursor-pointer ${
                  showHistory
                    ? 'bg-accent/15 text-accent'
                    : 'text-muted hover:text-ink hover:bg-surface-elevated'
                }`}
              >
                <History className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            title={lang === 'vi' ? 'Đóng trợ lý' : 'Close assistant'}
            aria-label={lang === 'vi' ? 'Đóng trợ lý' : 'Close assistant'}
            className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-surface-elevated cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live @context chips strip */}
      <div className="px-4 py-2.5 border-b border-hairline bg-bg/50 space-y-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted mr-1">
            {lang === 'vi' ? 'Ngữ cảnh:' : 'Context:'}
          </span>
          {availableSystems.length === 0 ? (
            <span className="text-[11px] text-muted italic">
              {lang === 'vi' ? 'Mở một bộ môn để đính kèm lá số' : 'Visit a chart tab to attach'}
            </span>
          ) : (
            availableSystems.map((sys) => {
              const isPrimary = sys === primaryContext?.system;
              const isAttached = isPrimary || attachedSystems.includes(sys);
              const label =
                lang === 'vi' ? SYSTEM_SHORT_LABELS[sys].vi : SYSTEM_SHORT_LABELS[sys].en;
              return (
                <button
                  key={sys}
                  type="button"
                  onClick={() => {
                    if (!isPrimary) toggleAttachedSystem(sys);
                  }}
                  title={
                    isPrimary
                      ? lang === 'vi'
                        ? 'Bộ môn đang mở'
                        : 'Active tab'
                      : lang === 'vi'
                        ? 'Nhấn để bật/tắt ngữ cảnh đính kèm'
                        : 'Click to toggle attached context'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                    isPrimary
                      ? 'border-accent bg-accent text-accent-ink cursor-default'
                      : isAttached
                        ? 'border-accent/70 bg-accent/15 text-ink cursor-pointer'
                        : 'border-hairline bg-surface text-muted hover:text-ink cursor-pointer'
                  }`}
                >
                  <span>@{label}</span>
                </button>
              );
            })
          )}
        </div>

        {/* Mode toggle */}
        <div
          role="group"
          aria-label={lang === 'vi' ? 'Phong cách luận giải' : 'Reading style'}
          className="grid grid-cols-2 w-full rounded-md border border-hairline bg-bg p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setReadingMode('psychology')}
            className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer truncate ${
              readingMode === 'psychology'
                ? 'bg-accent text-accent-ink'
                : 'text-muted hover:text-ink'
            }`}
          >
            {lang === 'vi' ? 'Ngắn gọn' : 'Concise'}
          </button>
          <button
            type="button"
            onClick={() => setReadingMode('academic')}
            className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer truncate ${
              readingMode === 'academic'
                ? 'bg-accent text-accent-ink'
                : 'text-muted hover:text-ink'
            }`}
          >
            {lang === 'vi' ? 'Chi tiết' : 'Detailed'}
          </button>
        </div>
      </div>

      {/* Main Body */}
      {authStatus === 'checking' ? (
        <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-center items-center text-center space-y-3">
          <Loader2 className="w-5 h-5 animate-spin text-accent" />
          <p className="text-xs text-muted">
            {lang === 'vi' ? 'Đang kiểm tra phiên đăng nhập...' : 'Checking session...'}
          </p>
        </div>
      ) : !currentUser ? (
        <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-center items-center text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-accent/15 border border-accent/40 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-accent" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <h3 className="font-heading text-lg font-semibold text-ink">
              {lang === 'vi'
                ? 'Đăng nhập để trò chuyện cùng Trợ lý Minh Kính'
                : 'Sign in to chat with Minh Kính Assistant'}
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              {lang === 'vi'
                ? 'Trợ lý đọc trực tiếp lá số bạn đang xem, đối chiếu cổ thư đúng trường phái và lưu lại toàn bộ lịch sử hội thoại riêng tư của bạn.'
                : 'The assistant reads your live chart, cross-references classical texts, and saves your private conversation history.'}
            </p>
          </div>
          <div className="flex flex-col w-full max-w-xs gap-2 pt-1">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="w-full py-2.5 px-4 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Đăng nhập / Đăng ký' : 'Sign In / Register'}</span>
            </button>
          </div>
        </div>
      ) : showHistory ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-ink">
              {lang === 'vi' ? 'Lịch sử hội thoại' : 'Conversation History'}
            </p>
            <button
              type="button"
              onClick={handleNewChat}
              className="text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              {lang === 'vi' ? '+ Tạo đoạn chat mới' : '+ New chat'}
            </button>
          </div>
          {loadingSessions ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-muted" />
            </div>
          ) : sessions.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">
              {lang === 'vi'
                ? 'Chưa có cuộc trò chuyện nào được lưu.'
                : 'No saved conversations yet.'}
            </p>
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <div
                  key={s.sessionId}
                  onClick={() => handleLoadThread(s.sessionId)}
                  className={`group rounded-md border p-3 cursor-pointer transition-colors ${
                    activeSessionId === s.sessionId
                      ? 'border-accent bg-surface-elevated'
                      : 'border-hairline bg-bg hover:border-accent/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-ink line-clamp-2">{s.title}</p>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteThread(s.sessionId, e)}
                      aria-label={lang === 'vi' ? 'Xóa hội thoại' : 'Delete conversation'}
                      className="p-1 text-muted hover:text-accent shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-muted mt-1">
                    {s.messageCount} {lang === 'vi' ? 'tin nhắn' : 'messages'} ·{' '}
                    {s.updatedAt.slice(0, 10)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Chat timeline */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-4 min-w-0">
            {turns.length === 0 ? (
              <div className="space-y-4 py-2">
                <p className="text-xs text-muted leading-relaxed">
                  {lang === 'vi'
                    ? 'Đặt câu hỏi về lá số đang mở, hoặc đính kèm thêm các bộ môn khác ở thanh ngữ cảnh phía trên để soi chiếu liên hệ thống.'
                    : 'Ask about your active chart, or toggle additional visited disciplines above for a cross-system reading.'}
                </p>
                {suggestions.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-muted">
                      {lang === 'vi' ? 'Gợi ý nhanh:' : 'Quick prompts:'}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => sendMessage(s)}
                          className="text-left text-xs px-3 py-2 rounded-md border border-hairline bg-bg text-ink hover:border-accent transition-colors cursor-pointer break-words"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              turns.map((turn) => {
                if (turn.role === 'divider') {
                  return (
                    <div key={turn.id} className="flex items-center gap-2 py-1">
                      <div className="h-px flex-1 bg-hairline" />
                      <span className="text-[10px] text-muted px-2 py-0.5 rounded-full border border-hairline bg-bg">
                        {lang === 'vi' ? `Đang xem: ${turn.content}` : `Viewing: ${turn.content}`}
                      </span>
                      <div className="h-px flex-1 bg-hairline" />
                    </div>
                  );
                }

                if (turn.role === 'user') {
                  return (
                    <div key={turn.id} className="flex justify-end">
                      <div className="max-w-[88%] rounded-lg bg-accent text-accent-ink px-3.5 py-2.5 text-xs leading-relaxed break-words">
                        {turn.content}
                      </div>
                    </div>
                  );
                }

                const isCitOpen = Boolean(expandedCitations[turn.id]);
                const isActiveStreamTurn = isStreaming && turn.id === streamingTurnId;
                const displayContent = turn.content ? cleanDisplayContent(turn.content) : '';
                const composingLabel =
                  lang === 'vi'
                    ? COMPOSING_PHASES_VI[composingPhaseIdx]
                    : COMPOSING_PHASES_EN[composingPhaseIdx];

                return (
                  <div key={turn.id} className="space-y-2 min-w-0">
                    <div className="rounded-lg border border-hairline bg-bg px-3.5 py-3 text-xs leading-relaxed break-words min-w-0 overflow-hidden">
                      {displayContent ? (
                        <div className="reading-prose text-xs break-words">
                          <Markdown>{displayContent}</Markdown>
                          {isActiveStreamTurn && (
                            <span
                              aria-label={lang === 'vi' ? 'Đang viết...' : 'Typing...'}
                              className="ai-stream-caret"
                            />
                          )}
                        </div>
                      ) : isActiveStreamTurn ? (
                        <div
                          data-ai-composing
                          className="space-y-2.5 py-0.5"
                          aria-live="polite"
                        >
                          <div className="flex items-center gap-2 text-muted">
                            <span className="inline-flex items-center gap-1" aria-hidden="true">
                              <span className="ai-typing-dot" style={{ animationDelay: '0ms' }} />
                              <span className="ai-typing-dot" style={{ animationDelay: '180ms' }} />
                              <span className="ai-typing-dot" style={{ animationDelay: '360ms' }} />
                            </span>
                            <span className="text-[11px] font-medium text-ink/80">
                              {composingLabel}
                            </span>
                          </div>
                          <div className="space-y-1.5" aria-hidden="true">
                            <div className="ai-shimmer-bar h-2.5 w-[92%] rounded-full" />
                            <div className="ai-shimmer-bar h-2.5 w-[78%] rounded-full" />
                            <div className="ai-shimmer-bar h-2.5 w-[56%] rounded-full" />
                          </div>
                        </div>
                      ) : null}
                    </div>

                    {turn.citations && turn.citations.length > 0 && (
                      <div className="pl-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCitations((prev) => ({ ...prev, [turn.id]: !prev[turn.id] }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink cursor-pointer"
                        >
                          {isCitOpen ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                          <BookMarked className="w-3 h-3 text-accent" />
                          <span>
                            {lang === 'vi'
                              ? `Nguồn cổ thư tham chiếu (${turn.citations.length})`
                              : `Classical References (${turn.citations.length})`}
                          </span>
                        </button>
                        {isCitOpen && (
                          <ol className="mt-1.5 space-y-1 text-[11px] text-muted pl-4">
                            {turn.citations.map((c, i) => (
                              <li key={`${turn.id}-${c.slug}-${i}`} className="break-words">
                                <span className="text-ink font-medium">[{i + 1}]</span>{' '}
                                {lang === 'vi' ? c.titleVi : c.titleEn} · {c.sourceBook} /{' '}
                                {c.chapter}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {statusNotice && (
              <p className="text-[11px] text-accent-secondary bg-bg border border-hairline rounded-md px-3 py-2">
                {statusNotice}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs text-accent bg-bg border border-accent rounded-md px-3 py-2">
                {errorMsg}
              </p>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-hairline bg-surface shrink-0 space-y-2"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={
                lang === 'vi'
                  ? 'Nhập câu hỏi... (Enter để gửi, Shift+Enter xuống dòng)'
                  : 'Ask a question... (Enter to send, Shift+Enter for newline)'
              }
              className="w-full min-w-0 px-3 py-2 text-xs rounded-md bg-bg border border-hairline text-ink placeholder:text-muted focus:outline-none focus:border-accent resize-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-muted">
                {lang === 'vi'
                  ? 'Chiêm nghiệm tham khảo · Không thay thế tư vấn chuyên môn'
                  : 'Contemplative reference only'}
              </span>
              <button
                type="submit"
                disabled={isStreaming}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {isStreaming ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{lang === 'vi' ? 'Gửi' : 'Send'}</span>
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop IDE Push/Split Docked Pane */}
      <aside
        aria-label={lang === 'vi' ? 'Trợ lý Minh Kính' : 'Minh Kính Assistant'}
        style={{ width: panelWidth }}
        className="hidden lg:flex sticky top-16 h-[calc(100vh-4rem)] shrink-0 border-l border-hairline bg-surface flex-col relative z-20 overflow-hidden"
      >
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={lang === 'vi' ? 'Kéo để đổi độ rộng trợ lý' : 'Resize assistant panel'}
          onMouseDown={handleResizeStart}
          className="absolute inset-y-0 -left-1 w-2 cursor-col-resize hover:bg-accent/40 transition-colors z-30"
        />
        {panelInner}
      </aside>

      {/* Mobile / Tablet Overlay Drawer */}
      <div className="lg:hidden fixed inset-0 z-40 flex justify-end">
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        />
        <aside
          aria-label={lang === 'vi' ? 'Trợ lý Minh Kính' : 'Minh Kính Assistant'}
          className="relative z-10 w-full max-w-md h-full border-l border-hairline bg-surface shadow-2xl flex flex-col overflow-hidden"
        >
          {panelInner}
        </aside>
      </div>
    </>
  );
}
