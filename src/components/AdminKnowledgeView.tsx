'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Database, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { authFetch } from '../lib/auth-client.ts';

interface KnowledgeRow {
  id: number;
  slug: string;
  system: 'tu_vi' | 'bat_tu' | 'western' | 'zodiac' | 'tarot';
  school: string;
  entities: string[];
  sourceBook: string;
  chapter: string;
  titleVi: string;
  titleEn: string;
  contentVi: string;
  contentEn: string;
}

interface AdminData {
  countsBySystem: Array<{ system: string; school: string; count: number }>;
  cacheStats: { entries: number; totalHits: number };
  models: { fast: string; main: string };
  items: KnowledgeRow[];
}

export function AdminKnowledgeView() {
  const { lang, authLoading, currentUser } = useAppContext();
  const isAdmin = !authLoading && currentUser?.role === 'admin';

  const [data, setData] = useState<AdminData | null>(null);
  const [systemFilter, setSystemFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    slug: '',
    system: 'tu_vi' as KnowledgeRow['system'],
    school: 'nam_phai',
    entities: '',
    sourceBook: '',
    chapter: '',
    titleVi: '',
    titleEn: '',
    contentVi: '',
    contentEn: '',
  });

  const loadData = useCallback(async () => {
    try {
      const qs = systemFilter !== 'all' ? `?system=${systemFilter}` : '';
      const res = await authFetch(`/api/admin/knowledge${qs}`);
      if (!res.ok) throw new Error('Unable to load RAG catalog.');
      const json = (await res.json()) as AdminData;
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load knowledge catalog.');
    } finally {
      setLoading(false);
    }
  }, [systemFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    (async () => {
      try {
        const qs = systemFilter !== 'all' ? `?system=${systemFilter}` : '';
        const res = await authFetch(`/api/admin/knowledge${qs}`);
        if (!res.ok) throw new Error('Unable to load knowledge catalog.');
        const json = (await res.json()) as AdminData;
        if (active) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load knowledge catalog.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, systemFilter]);

  if (!isAdmin) {
    return null;
  }

  const totalUnits =
    data?.countsBySystem.reduce((sum, item) => sum + Number(item.count || 0), 0) ?? 0;

  const handleUpsert = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    const res = await authFetch('/api/admin/knowledge', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        entities: form.entities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      setSaveMsg(lang === 'vi' ? 'Đã nạp đơn vị tri thức vào PostgreSQL pgvector.' : 'Saved knowledge unit to PostgreSQL pgvector.');
      setForm({
        slug: '',
        system: 'tu_vi',
        school: 'nam_phai',
        entities: '',
        sourceBook: '',
        chapter: '',
        titleVi: '',
        titleEn: '',
        contentVi: '',
        contentEn: '',
      });
      await loadData();
    } else {
      const errJson = await res.json().catch(() => ({ error: 'Save failed' }));
      setSaveMsg(errJson.error || 'Unable to save.');
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/knowledge?id=${id}`, { method: 'DELETE' });
    if (res.ok) await loadData();
  };

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-hairline">
        <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
          {lang === 'vi' ? 'Hybrid RAG · PostgreSQL pgvector + Full-Text RRF' : 'Hybrid RAG · PostgreSQL pgvector + FTS RRF'}
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-ink mt-1">
          {lang === 'vi' ? 'Kho Tri Thức Cổ Thư & Bộ Nhớ Đệm Free API' : 'Classical Knowledge Corpus & SHA-256 Cache'}
        </h1>
        <p className="text-sm text-muted mt-2 max-w-2xl">
          {lang === 'vi'
            ? 'Lưu trữ Đơn vị Tri thức Nguyên tử có lọc metadata trước khi tìm vector, đảm bảo tuyệt đối không trộn lẫn trường phái.'
            : 'Atomic Knowledge Units with strict school metadata pre-filtering prior to hybrid vector + BM25 RRF retrieval.'}
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <p className="text-xs text-muted">
            {lang === 'vi' ? 'Tổng đơn vị tri thức (pgvector)' : 'Atomic Knowledge Units'}
          </p>
          <p className="font-data tabular-nums text-2xl font-semibold text-ink">{totalUnits}</p>
          <p className="text-xs text-muted">
            {lang === 'vi' ? '78 Tarot · 14 Chính tinh · 12 Hoàng đạo · 10 Thập thần · Hành tinh' : '78 Tarot · 14 Major Stars · 12 Zodiac · 10 Ten Gods · Planets'}
          </p>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <p className="text-xs text-muted">
            {lang === 'vi' ? 'Bộ nhớ đệm luận giải SHA-256' : 'SHA-256 Reading Cache'}
          </p>
          <p className="font-data tabular-nums text-2xl font-semibold text-ink">
            {data?.cacheStats.entries ?? 0}
          </p>
          <p className="text-xs text-muted font-data tabular-nums">
            {lang === 'vi' ? 'Tổng lượt phục vụ từ cache:' : 'Total cache hits:'} {data?.cacheStats.totalHits ?? 0}
          </p>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <p className="text-xs text-muted">
            {lang === 'vi' ? 'Cấu hình Model Google AI Studio (.env)' : 'Dynamic Gemini Models (.env)'}
          </p>
          <p className="font-data text-sm font-semibold text-accent mt-1">
            FAST: {data?.models.fast ?? 'gemini-3.1-flash-lite'}
          </p>
          <p className="font-data text-sm font-semibold text-ink">
            MAIN: {data?.models.main ?? 'gemini-3.5-flash-lite'}
          </p>
        </div>
      </section>

      {data && data.countsBySystem.length > 0 && (
        <section className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-accent" />
              <h2 className="font-heading text-lg font-semibold text-ink">
                {lang === 'vi' ? 'Phân bổ theo Hệ thống & Trường phái' : 'Breakdown by System & School'}
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {['all', 'tu_vi', 'bat_tu', 'western', 'zodiac', 'tarot'].map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => setSystemFilter(sys)}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    systemFilter === sys
                      ? 'border-accent bg-accent text-accent-ink font-medium'
                      : 'border-hairline bg-bg text-muted hover:text-ink'
                  }`}
                >
                  {sys}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {data.countsBySystem.map((row, idx) => (
              <div key={idx} className="rounded-md bg-bg border border-hairline p-3 flex justify-between gap-2">
                <span className="text-ink font-medium truncate">
                  {row.system} · {row.school}
                </span>
                <span className="font-data tabular-nums text-accent font-semibold">{row.count}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-accent" />
          <h2 className="font-heading text-lg font-semibold text-ink">
            {lang === 'vi' ? 'Nạp thêm Đơn vị Tri thức (Quyền Admin)' : 'Add Atomic Knowledge Unit (Admin)'}
          </h2>
        </div>

          <form onSubmit={handleUpsert} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              required
              placeholder="slug (e.g. tuvi-tu-vi-menh)"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <SelectField
              size="md"
              value={form.system}
              onChange={(val) => setForm((f) => ({ ...f, system: val as KnowledgeRow['system'] }))}
              options={[
                { value: 'tu_vi', label: 'tu_vi' },
                { value: 'bat_tu', label: 'bat_tu' },
                { value: 'western', label: 'western' },
                { value: 'zodiac', label: 'zodiac' },
                { value: 'tarot', label: 'tarot' },
              ]}
            />
            <input
              required
              placeholder="school (e.g. nam_phai, bac_phai)"
              value={form.school}
              onChange={(e) => setForm((f) => ({ ...f, school: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <input
              required
              placeholder="entities (comma-separated)"
              value={form.entities}
              onChange={(e) => setForm((f) => ({ ...f, entities: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <input
              required
              placeholder="sourceBook"
              value={form.sourceBook}
              onChange={(e) => setForm((f) => ({ ...f, sourceBook: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <input
              required
              placeholder="chapter"
              value={form.chapter}
              onChange={(e) => setForm((f) => ({ ...f, chapter: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <input
              required
              placeholder="Title (Vietnamese)"
              value={form.titleVi}
              onChange={(e) => setForm((f) => ({ ...f, titleVi: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <input
              required
              placeholder="Title (English)"
              value={form.titleEn}
              onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <textarea
              required
              rows={2}
              placeholder="Content (Vietnamese)"
              value={form.contentVi}
              onChange={(e) => setForm((f) => ({ ...f, contentVi: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <textarea
              required
              rows={2}
              placeholder="Content (English)"
              value={form.contentEn}
              onChange={(e) => setForm((f) => ({ ...f, contentEn: e.target.value }))}
              className="px-3 py-2 rounded-md bg-bg border border-hairline"
            />
            <div className="sm:col-span-2 flex items-center gap-3">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-accent-ink cursor-pointer"
              >
                {lang === 'vi' ? 'Lưu & Lập chỉ mục Vector' : 'Save & Index Vector'}
              </button>
              {saveMsg && <p className="text-xs text-accent">{saveMsg}</p>}
            </div>
          </form>
        </section>

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink">
          {lang === 'vi' ? 'Danh mục đơn vị tri thức mẫu trong PostgreSQL' : 'Indexed Corpus Sample in PostgreSQL'}
        </h2>
        {error && <p className="text-sm text-accent">{error}</p>}
        {loading ? (
          <p className="text-sm text-muted">{lang === 'vi' ? 'Đang truy vấn pgvector...' : 'Querying pgvector...'}</p>
        ) : (
          <div className="divide-y divide-hairline rounded-lg border border-hairline bg-surface">
            {(data?.items ?? []).map((item) => (
              <div key={item.id} className="p-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-accent font-medium">
                    {item.system} · {item.school} · {item.sourceBook} / {item.chapter}
                  </p>
                  <h3 className="font-heading text-base font-semibold text-ink">
                    {lang === 'vi' ? item.titleVi : item.titleEn}
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    {lang === 'vi' ? item.contentVi : item.contentEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.slug}`}
                  className="p-1.5 text-muted hover:text-accent cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
