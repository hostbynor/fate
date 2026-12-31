'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { authFetch } from '../lib/auth-client.ts';

interface JournalEntry {
  id: number;
  system: 'tarot' | 'tu_vi' | 'bat_tu' | 'western' | 'cross_system';
  title: string;
  question?: string | null;
  spreadType?: string | null;
  reflection: string;
  aiSummary?: string | null;
  tags?: string[];
  createdAt?: string;
}

const LOCAL_STORAGE_KEY = 'minhkinh_guest_journals_v1';

const SYSTEM_LABELS: Record<JournalEntry['system'], { vi: string; en: string }> = {
  tarot: { vi: 'Tarot', en: 'Tarot' },
  tu_vi: { vi: 'Tử Vi', en: 'Zi Wei' },
  bat_tu: { vi: 'Bát Tự', en: 'BaZi' },
  western: { vi: 'Bản Đồ Sao', en: 'Natal Chart' },
  cross_system: { vi: 'Song hệ', en: 'Cross-System' },
};

export function JournalView() {
  const { lang, currentUser, authStatus, authMode, openAuthModal } = useAppContext();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [system, setSystem] = useState<JournalEntry['system']>('tarot');
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [reflection, setReflection] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    if (currentUser) {
      try {
        const res = await authFetch('/api/journals');
        if (res.ok) {
          const data = (await res.json()) as { journals: JournalEntry[] };
          setEntries(data.journals ?? []);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback below
      }
    }

    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as JournalEntry[]) : [];
      setEntries(Array.isArray(parsed) ? parsed : []);
    } catch {
      setEntries([]);
    }
    setLoading(false);
  }, [currentUser]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (currentUser) {
        try {
          const res = await authFetch('/api/journals');
          if (res.ok) {
            const data = (await res.json()) as { journals: JournalEntry[] };
            if (active) {
              setEntries(data.journals ?? []);
              setLoading(false);
            }
            return;
          }
        } catch {
          // Fallback below
        }
      }

      if (active) {
        try {
          const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
          const parsed = raw ? (JSON.parse(raw) as JournalEntry[]) : [];
          setEntries(Array.isArray(parsed) ? parsed : []);
        } catch {
          setEntries([]);
        }
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setStatusMsg(null);

    const payload = {
      system,
      title: title.trim(),
      question: question.trim() || null,
      reflection: reflection.trim(),
      tags: [system],
    };

    if (currentUser) {
      try {
        const res = await authFetch('/api/journals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setTitle('');
          setQuestion('');
          setReflection('');
          setStatusMsg(lang === 'vi' ? 'Đã lưu ghi chép vào tài khoản của bạn.' : 'Saved journal note to your account.');
          await loadEntries();
          return;
        }
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg(
          errData.error ||
            (lang === 'vi'
              ? 'Không thể lưu ghi chép vào tài khoản lúc này.'
              : 'Unable to save journal entry to your account right now.'),
        );
      } catch {
        setStatusMsg(
          lang === 'vi'
            ? 'Không thể kết nối máy chủ để lưu ghi chép.'
            : 'Unable to reach server to save journal entry.',
        );
      }
      return;
    }

    const nextItem: JournalEntry = {
      id: Date.now(),
      ...payload,
      createdAt: new Date().toISOString(),
    };
    const updated = [nextItem, ...entries].slice(0, 40);
    setEntries(updated);
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // noop
    }
    setTitle('');
    setQuestion('');
    setReflection('');
    setStatusMsg(
      lang === 'vi'
        ? 'Đã lưu trên thiết bị này (đăng nhập tài khoản để đồng bộ lâu dài).'
        : 'Saved on this device (sign in to sync across devices).',
    );
  };

  const handleDelete = async (id: number) => {
    if (currentUser) {
      try {
        const res = await authFetch(`/api/journals?id=${id}`, { method: 'DELETE' });
        if (res.ok) {
          await loadEntries();
          return;
        }
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setStatusMsg(
          errData.error ||
            (lang === 'vi'
              ? 'Không thể xóa mục nhật ký lúc này.'
              : 'Unable to delete journal entry right now.'),
        );
      } catch {
        setStatusMsg(
          lang === 'vi'
            ? 'Không thể kết nối máy chủ để xóa mục nhật ký.'
            : 'Unable to reach server to delete journal entry.',
        );
      }
      return;
    }

    const updated = entries.filter((item) => item.id !== id);
    setEntries(updated);
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // noop
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
            {lang === 'vi' ? 'Nhật Ký Chiêm Nghiệm & Đối Chứng Vận Hạn' : 'Contemplative Tarot & Destiny Journal'}
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-ink mt-1">
            {lang === 'vi' ? 'Lưu Trữ Trải Bài & Ghi Chép Cá Nhân' : 'Personal Spread Archive & Reflections'}
          </h1>
          <p className="text-sm text-muted mt-2 max-w-2xl">
            {authStatus === 'checking'
              ? lang === 'vi'
                ? 'Đang kiểm tra trạng thái đồng bộ tài khoản...'
                : 'Checking account sync status...'
              : currentUser
                ? lang === 'vi'
                  ? 'Đang đồng bộ trực tiếp với tài khoản cá nhân của bạn.'
                  : 'Synced directly with your private account.'
                : lang === 'vi'
                  ? 'Chế độ Khách lưu tạm trên thiết bị hiện tại. Đăng nhập tài khoản để lưu trữ lâu dài.'
                  : 'Guest mode stores notes on this device. Sign in to sync across devices.'}
          </p>
        </div>

        {authStatus === 'unauthenticated' && !currentUser && (
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 cursor-pointer shrink-0"
          >
            {authMode === 'oidc'
              ? lang === 'vi'
                ? 'Đăng nhập với HostByNor SSO'
                : 'Sign in with HostByNor SSO'
              : lang === 'vi'
                ? 'Đăng nhập để đồng bộ'
                : 'Sign in to Sync'}
          </button>
        )}
      </header>

      <section className="rounded-lg border border-hairline bg-surface p-5 sm:p-6">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-accent" />
            <h2 className="font-heading text-lg font-semibold text-ink">
              {lang === 'vi' ? 'Ghi chép chiêm nghiệm mới' : 'New Contemplative Note'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="j-system" className="block text-xs text-muted mb-1">
                {lang === 'vi' ? 'Bộ môn' : 'Discipline'}
              </label>
              <SelectField
                id="j-system"
                size="md"
                value={system}
                onChange={(val) => setSystem(val as JournalEntry['system'])}
                options={(Object.keys(SYSTEM_LABELS) as JournalEntry['system'][]).map((k) => ({
                  value: k,
                  label: lang === 'vi' ? SYSTEM_LABELS[k].vi : SYSTEM_LABELS[k].en,
                }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="j-title" className="block text-xs text-muted mb-1">
                {lang === 'vi' ? 'Tiêu đề ghi chép' : 'Entry Title'}
              </label>
              <input
                id="j-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  lang === 'vi'
                    ? 'Ví dụ: Trải bài đầu tháng · Lưu niên năm nay'
                    : 'e.g., Monthly check-in · Annual transit reflection'
                }
                className="w-full px-3 py-2 text-sm rounded-md bg-bg border border-hairline text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="j-question" className="block text-xs text-muted mb-1">
              {lang === 'vi' ? 'Câu hỏi / Bối cảnh (tùy chọn)' : 'Question / Context (optional)'}
            </label>
            <input
              id="j-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md bg-bg border border-hairline text-ink"
            />
          </div>

          <div>
            <label htmlFor="j-reflection" className="block text-xs text-muted mb-1">
              {lang === 'vi' ? 'Suy ngẫm & Kết quả đối chứng thực tế' : 'Reflection & Real-World Observations'}
            </label>
            <textarea
              id="j-reflection"
              rows={3}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md bg-bg border border-hairline text-ink"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 cursor-pointer"
            >
              {lang === 'vi' ? 'Lưu ghi chép' : 'Save Entry'}
            </button>
            {statusMsg && <p className="text-xs text-accent">{statusMsg}</p>}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <BookOpen className="w-4 h-4 text-accent" />
          <h2>
            {lang === 'vi' ? `Nhật ký đã lưu (${entries.length})` : `Saved Entries (${entries.length})`}
          </h2>
        </div>

        {loading ? (
          <p className="text-sm text-muted">{lang === 'vi' ? 'Đang tải nhật ký...' : 'Loading journal...'}</p>
        ) : entries.length === 0 ? (
          <div className="rounded-lg border border-hairline bg-surface p-8 text-center text-sm text-muted">
            {lang === 'vi'
              ? 'Chưa có ghi chép nào. Bạn có thể thêm trực tiếp ở trên hoặc bấm "Lưu Nhật ký" từ trang Tarot.'
              : 'No journal entries yet. Add one above or click Save on any Tarot spread.'}
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-lg border border-hairline bg-surface p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-accent font-medium">
                      {lang === 'vi'
                        ? SYSTEM_LABELS[entry.system]?.vi ?? entry.system
                        : SYSTEM_LABELS[entry.system]?.en ?? entry.system}
                      {entry.createdAt ? ` · ${entry.createdAt.slice(0, 10)}` : ''}
                    </p>
                    <h3 className="font-heading text-lg font-semibold text-ink mt-0.5">{entry.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    aria-label={lang === 'vi' ? 'Xóa mục nhật ký' : 'Delete journal entry'}
                    className="p-1.5 text-muted hover:text-accent cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {entry.question && (
                  <p className="text-xs text-muted">
                    <strong className="text-ink">{lang === 'vi' ? 'Câu hỏi:' : 'Question:'}</strong>{' '}
                    {entry.question}
                  </p>
                )}
                {entry.reflection && (
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-line">{entry.reflection}</p>
                )}
                {entry.aiSummary && (
                  <details className="pt-2 border-t border-hairline text-xs text-muted">
                    <summary className="cursor-pointer text-ink font-medium">
                      {lang === 'vi' ? 'Xem lại bản luận giải AI đính kèm' : 'View attached AI synthesis'}
                    </summary>
                    <p className="mt-2 whitespace-pre-line leading-relaxed">{entry.aiSummary}</p>
                  </details>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
