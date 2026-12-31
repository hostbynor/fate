'use client';

import React, { useMemo } from 'react';
import { NavLink } from './NavContext.tsx';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
  Orbit,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { getZodiacSignFromBirthDate } from '../engines/zodiac.ts';

export function HomeView() {
  const { lang, activeProfile, setDrawerOpen } = useAppContext();

  const sunSign = useMemo(
    () => getZodiacSignFromBirthDate(activeProfile.birthDate),
    [activeProfile.birthDate],
  );

  const disciplines = [
    {
      href: '/tu-vi',
      icon: Layers,
      eyebrowVi: 'Cổ Học Đông Phương · UTC+7',
      eyebrowEn: 'Classical Eastern · UTC+7',
      titleVi: 'Lá Số Tử Vi Đẩu Số',
      titleEn: 'Zi Wei Dou Shu Chart',
      descVi: '12 cung cổ điển với 4 trường phái minh bạch (Nam Phái, Thiên Lương, Trung Châu, Bắc Phái Phi Tinh).',
      descEn: 'Classic 12-palace grid with 4 transparent schools, leap-month rules, and Flying Four Transformations.',
      ctaVi: 'An sao 12 cung UTC+7',
      ctaEn: 'Open 12-palace UTC+7 chart',
    },
    {
      href: '/bat-tu',
      icon: Compass,
      eyebrowVi: 'Tiết Khí & Giờ Mặt Trời Thực',
      eyebrowEn: 'Solar Terms & True Solar Time',
      titleVi: 'Bát Tự Tứ Trụ (Tử Bình)',
      titleEn: 'BaZi Four Pillars',
      descVi: 'Hiệu chỉnh kinh độ và thời sai mặt trời, Tàng Can, Thập Thần, Ngũ Hành, 5 Đại Pháp Dụng Thần và Đại Vận 10 năm.',
      descEn: 'True solar time, Hidden Stems, Ten Gods, Five-Element strength, and 10-year Luck Pillars.',
      ctaVi: 'Tính Tứ Trụ & Dụng Thần',
      ctaEn: 'Calculate Four Pillars & Useful God',
    },
    {
      href: '/ban-do-sao',
      icon: Orbit,
      eyebrowVi: 'Thiên Văn Chàm · Ephemeris',
      eyebrowEn: 'Celestial Indigo · Ephemeris',
      titleVi: 'Bản Đồ Sao Tây Phương',
      titleEn: 'Western Natal Chart',
      descVi: 'Bản đồ sao tương tác, 10 hành tinh + La Hầu/Kế Đô + Chiron, Placidus ↔ Whole Sign và Vòng Transit.',
      descEn: 'Interactive natal wheel, 10 planets + Nodes + Chiron, Placidus ↔ Whole Sign, and Live Transits.',
      ctaVi: 'Mở biểu đồ tròn & Transit',
      ctaEn: 'Open natal wheel & transits',
    },
    {
      href: '/hoang-dao',
      icon: Sun,
      eyebrowVi: 'Xem Nhanh Không Cần Giờ Sinh',
      eyebrowEn: 'Quick Reading · No Birth Time',
      titleVi: '12 Cung Hoàng Đạo',
      titleEn: 'Sun Sign Zodiac',
      descVi: 'Thông điệp chiêm nghiệm ngày & tuần, phẩm chất nguyên tố và bộ soi tương hợp hai cung.',
      descEn: 'Daily and weekly contemplative prompts, elemental balance, and two-sign compatibility.',
      ctaVi: `${sunSign.nameVi} (${sunSign.elementVi})`,
      ctaEn: `${sunSign.nameEn} (${sunSign.elementEn})`,
    },
    {
      href: '/tarot',
      icon: Sparkles,
      eyebrowVi: 'Nhung Tím · 78 Lá RWS 3D',
      eyebrowEn: 'Velvet Mystique · 78 RWS 3D',
      titleVi: 'Tarot & Liên Kết Golden Dawn',
      titleEn: 'Tarot & Golden Dawn Bridge',
      descVi: 'Trải bài 78 lá cổ điển Xuôi/Ngược, Celtic Cross 10 lá lật 3D và soi nối Bản đồ sao gốc.',
      descEn: 'Full 78-card upright/reversed deck, 10-card 3D Celtic Cross, and Golden Dawn natal resonance.',
      ctaVi: '5 kiểu trải bài · 78 lá RWS',
      ctaEn: '5 spreads · 78 RWS deck',
    },
  ];

  return (
    <div className="space-y-12">
      <section className="pt-2 pb-10 border-b border-hairline grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8 space-y-5">
          <p className="text-xs uppercase tracking-[0.16em] text-accent font-medium">
            {lang === 'vi'
              ? 'Minh Kính · Cổ Học Đông – Tây & Chiêm Nghiệm'
              : 'Minh Kính · Eastern & Western Classical Studies'}
          </p>
          <h1 className="font-heading text-4xl sm:text-5xl font-semibold text-ink leading-[1.15] tracking-tight">
            {lang === 'vi'
              ? 'Một hồ sơ sinh, năm hệ quy chiếu minh bạch và tĩnh lặng.'
              : 'One birth profile, five quiet lenses of contemplation.'}
          </h1>
          <p className="text-base text-muted leading-relaxed max-w-2xl">
            {lang === 'vi'
              ? 'Mọi lá số Tử Vi, Bát Tự Giờ Mặt Trời Thực, Bản đồ sao thiên văn và trải bài 78 lá Tarot đều được lập chuẩn xác trước — phần luận giải luôn bám sát lá số gốc và cổ thư đúng trường phái.'
              : 'Every Zi Wei grid, True Solar Time BaZi chart, astronomical Natal Wheel, and 78-card Tarot spread is calculated accurately first—readings stay grounded in your chart and classical texts.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <NavLink
              href="/tu-vi"
              className="px-5 py-2.5 text-sm font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-2 transition-opacity"
            >
              <span>{lang === 'vi' ? 'Xem Lá Số Tử Vi' : 'Open Zi Wei Chart'}</span>
              <ArrowRight className="w-4 h-4" />
            </NavLink>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-5 py-2.5 text-sm font-medium rounded-md border border-hairline bg-surface hover:bg-surface-elevated text-ink inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <User className="w-4 h-4 text-accent" />
              <span>{lang === 'vi' ? 'Chỉnh Hồ sơ Sinh Đồng bộ' : 'Edit Unified Birth Profile'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-lg border border-hairline bg-surface p-5 space-y-3">
          <p className="text-xs uppercase tracking-[0.12em] text-muted">
            {lang === 'vi' ? 'Hồ sơ đang đồng bộ' : 'Active Synchronized Profile'}
          </p>
          <p className="font-heading text-2xl font-semibold text-ink">{activeProfile.name}</p>
          <dl className="space-y-1.5 text-xs text-muted border-t border-hairline pt-3">
            <div className="flex justify-between gap-2">
              <dt>{lang === 'vi' ? 'Ngày sinh' : 'Birth Date'}</dt>
              <dd className="font-data tabular-nums text-ink">{activeProfile.birthDate}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>{lang === 'vi' ? 'Giờ sinh' : 'Birth Time'}</dt>
              <dd className="font-data tabular-nums text-ink">
                {activeProfile.birthTimeKnown && activeProfile.birthTime
                  ? activeProfile.birthTime
                  : lang === 'vi'
                    ? 'Chưa rõ'
                    : 'Unknown'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>{lang === 'vi' ? 'Nơi sinh' : 'Location'}</dt>
              <dd className="text-ink">{activeProfile.birthPlace}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>{lang === 'vi' ? 'Tọa độ' : 'Coordinates'}</dt>
              <dd className="font-data tabular-nums text-ink">
                {activeProfile.latitude.toFixed(2)}°N, {activeProfile.longitude.toFixed(2)}°E
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-label={lang === 'vi' ? 'Năm bộ môn huyền học' : 'Five Metaphysical Disciplines'} className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-ink">
              {lang === 'vi' ? 'Năm Không Gian Chiêm Nghiệm' : 'Five Dedicated Study Spaces'}
            </h2>
            <p className="text-sm text-muted mt-1">
              {lang === 'vi'
                ? 'Mỗi bộ môn mang bảng màu và hệ chữ tối ưu riêng, đồng bộ tự động từ một hồ sơ sinh duy nhất.'
                : 'Each discipline carries its own tailored visual palette and typography, synced from one profile.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {disciplines.map((d) => {
            const Icon = d.icon;
            return (
              <NavLink
                key={d.href}
                href={d.href}
                className="group rounded-lg border border-hairline bg-surface hover:border-accent transition-colors p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>{lang === 'vi' ? d.eyebrowVi : d.eyebrowEn}</span>
                    <Icon className="w-4 h-4 text-accent" />
                  </div>
                  <h3 className="font-heading text-xl font-semibold text-ink group-hover:text-accent transition-colors">
                    {lang === 'vi' ? d.titleVi : d.titleEn}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {lang === 'vi' ? d.descVi : d.descEn}
                  </p>
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink truncate">
                    {lang === 'vi' ? d.ctaVi : d.ctaEn}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </NavLink>
            );
          })}

          <NavLink
            href="/so-sanh"
            className="group rounded-lg border border-hairline bg-surface hover:border-accent transition-colors p-5 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{lang === 'vi' ? 'Liên Hệ Thống & 16 Câu Hỏi' : 'Cross-System & 16 Questions'}</span>
                <BookOpen className="w-4 h-4 text-accent" />
              </div>
              <h3 className="font-heading text-xl font-semibold text-ink group-hover:text-accent transition-colors">
                {lang === 'vi' ? 'Soi Chiếu Song Hệ & Dò Giờ Sinh' : 'Cross-System & Rectification'}
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                {lang === 'vi'
                  ? 'Đối chiếu điểm hội tụ Tử Vi × Bát Tự, Tarot × Transit và xác định khung giờ sinh khả dĩ qua 16 câu hỏi.'
                  : 'Compare Tử Vi × BaZi or Tarot × Transit convergence, plus estimate an unknown birth hour via 16 questions.'}
              </p>
            </div>
            <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink">
                {lang === 'vi' ? 'Mở công cụ liên hệ thống' : 'Open synthesis workbench'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </NavLink>
        </div>
      </section>
    </div>
  );
}
