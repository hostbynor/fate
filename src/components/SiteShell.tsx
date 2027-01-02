'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { NavLink, useNav } from './NavContext.tsx';
import {
  BookOpen,
  Compass,
  Database,
  Globe,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Save,
  Sparkles,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { useAssistant } from './AssistantContext.tsx';
import { AiSidepanel } from './AiSidepanel.tsx';
import { ToggleSwitch } from './ui/ToggleSwitch.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { NumberStepper } from './ui/NumberStepper.tsx';
import { CITY_PRESETS, type BirthInput } from '../engines/types.ts';

export function SiteShell({
  children,
  showEasternToggle = false,
}: {
  children: React.ReactNode;
  showEasternToggle?: boolean;
}) {
  const { pathname } = useNav();
  const {
    lang,
    setLang,
    readingMode,
    setReadingMode,
    colorScheme,
    toggleColorScheme,
    activeProfile,
    setActiveProfile,
    savedProfiles,
    saveCurrentProfileToDb,
    deleteSavedProfile,
    drawerOpen,
    setDrawerOpen,
    currentUser,
    userRole,
    authStatus,
    authMode,
    openAuthModal,
    handleSignOut,
    authError,
  } = useAppContext();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draft, setDraft] = useState<BirthInput>(activeProfile);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const { isOpen: assistantOpen, toggleOpen: toggleAssistant } = useAssistant();

  const openDrawer = () => {
    setDraft(activeProfile);
    setSaveMessage(null);
    setDrawerOpen(true);
  };

  const navItems = [
    { href: '/tu-vi', vi: 'Tử Vi', en: 'Zi Wei' },
    { href: '/bat-tu', vi: 'Bát Tự', en: 'BaZi' },
    { href: '/ban-do-sao', vi: 'Bản Đồ Sao', en: 'Natal Chart' },
    { href: '/hoang-dao', vi: 'Hoàng Đạo', en: 'Zodiac' },
    { href: '/tarot', vi: 'Tarot', en: 'Tarot' },
  ];

  const handleCitySelect = (cityId: string) => {
    const city = CITY_PRESETS.find((c) => c.id === cityId);
    if (!city) return;
    setDraft((prev) => ({
      ...prev,
      birthPlace: lang === 'vi' ? city.nameVi : city.nameEn,
      latitude: city.latitude,
      longitude: city.longitude,
      timezoneOffset: city.timezoneOffset,
    }));
  };

  const handleApplyProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.birthDate) return;
    setActiveProfile({
      ...draft,
      name: draft.name.trim(),
      birthTime: draft.birthTimeKnown ? (draft.birthTime || '09:30') : null,
    });
    setSaveMessage(
      lang === 'vi'
        ? 'Đã cập nhật hồ sơ đồng bộ cho cả 5 bộ môn.'
        : 'Unified birth profile updated across all 5 disciplines.',
    );
  };

  const handleSaveToCloud = async () => {
    const normalized: BirthInput = {
      ...draft,
      name: draft.name.trim() || 'Minh Anh',
      birthTime: draft.birthTimeKnown ? (draft.birthTime || '09:30') : null,
    };
    setActiveProfile(normalized);
    const ok = await saveCurrentProfileToDb(normalized);
    setSaveMessage(
      ok
        ? lang === 'vi'
          ? 'Đã lưu hồ sơ vào tài khoản của bạn.'
          : 'Saved profile to your account.'
        : lang === 'vi'
          ? 'Cần đăng nhập tài khoản để lưu nhiều hồ sơ.'
          : 'Sign in to save multiple profiles.',
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-hairline bg-bg/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <NavLink
            href="/"
            className="font-heading text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            Minh Kính
          </NavLink>

          <nav
            aria-label={lang === 'vi' ? 'Điều hướng chính' : 'Primary navigation'}
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <NavLink
                  key={item.href}
                  href={item.href}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isActive ? 'text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  <span>{lang === 'vi' ? item.vi : item.en}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-accent"
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleAssistant}
              title={lang === 'vi' ? 'Trợ lý Minh Kính (Ctrl+I)' : 'Minh Kính Assistant (Ctrl+I)'}
              aria-pressed={assistantOpen}
              className={`px-3.5 py-2 text-sm font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                assistantOpen
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-hairline bg-surface text-ink hover:border-accent'
              }`}
            >
              <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>{lang === 'vi' ? 'Trợ lý' : 'Assistant'}</span>
            </button>

            <button
              type="button"
              onClick={openDrawer}
              className="px-4 py-2 text-sm font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>{lang === 'vi' ? 'Hồ sơ' : 'Profile'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={lang === 'vi' ? 'Mở menu điều hướng' : 'Toggle navigation menu'}
              className="md:hidden p-2 rounded-md border border-hairline text-ink hover:bg-surface cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-hairline bg-surface px-4 py-3 flex flex-wrap gap-3"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  pathname === item.href
                    ? 'bg-accent text-accent-ink'
                    : 'text-ink hover:bg-bg'
                }`}
              >
                {lang === 'vi' ? item.vi : item.en}
              </NavLink>
            ))}
            <NavLink
              href="/so-sanh"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm text-muted hover:text-ink"
            >
              {lang === 'vi' ? 'Song hệ & Dò giờ sinh' : 'Cross-System & Rectify'}
            </NavLink>
            <NavLink
              href="/nhat-ky"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm text-muted hover:text-ink"
            >
              {lang === 'vi' ? 'Nhật ký' : 'Journal'}
            </NavLink>
          </nav>
        )}
      </header>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="border-b border-hairline bg-surface/60">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-ink">{activeProfile.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-data tabular-nums">
              {activeProfile.birthDate}
              {activeProfile.birthTimeKnown && activeProfile.birthTime
                ? ` · ${activeProfile.birthTime}`
                : lang === 'vi'
                  ? ' · Chưa rõ giờ sinh'
                  : ' · Birth time unknown'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeProfile.birthPlace}</span>
            <button
              type="button"
              onClick={openDrawer}
              className="ml-1 underline underline-offset-2 text-accent hover:opacity-80 cursor-pointer"
            >
              {lang === 'vi' ? 'Đổi thông số' : 'Edit'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleColorScheme}
              data-theme-toggle
              aria-label={
                colorScheme === 'light'
                  ? lang === 'vi'
                    ? 'Chuyển sang giao diện Tối'
                    : 'Switch to Dark mode'
                  : lang === 'vi'
                    ? 'Chuyển sang giao diện Sáng'
                    : 'Switch to Light mode'
              }
              className="inline-flex items-center gap-1.5 text-ink hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
            >
              {colorScheme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'vi' ? 'Tối' : 'Dark'}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'vi' ? 'Sáng' : 'Light'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
              className="inline-flex items-center gap-1.5 text-ink hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'vi' ? 'EN' : 'VI'}</span>
            </button>

            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <NavLink
              href="/so-sanh"
              className="hidden sm:inline hover:text-ink transition-colors whitespace-nowrap"
            >
              {lang === 'vi' ? 'Song hệ & Dò giờ' : 'Cross-System'}
            </NavLink>
            <NavLink
              href="/nhat-ky"
              className="hidden sm:inline hover:text-ink transition-colors whitespace-nowrap"
            >
              {lang === 'vi' ? 'Nhật ký' : 'Journal'}
            </NavLink>
          </div>
        </div>
      </div>

          <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
            {children}
          </main>

          <footer className="border-t border-hairline bg-surface/50 mt-12">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
              <div>
                <p className="font-heading text-sm font-semibold text-ink">Minh Kính</p>
                <p className="mt-1">
                  {lang === 'vi'
                    ? 'Không gian chiêm nghiệm cổ học Đông – Tây và biểu tượng tâm lý.'
                    : 'A contemplative space for Eastern–Western classical studies and psychological symbolism.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <NavLink href="/so-sanh" className="hover:text-ink transition-colors">
                  {lang === 'vi' ? 'Soi chiếu Song hệ' : 'Cross-System'}
                </NavLink>
                <NavLink href="/so-sanh#rectification" className="hover:text-ink transition-colors">
                  {lang === 'vi' ? 'Dò giờ sinh' : 'Birth Hour Rectification'}
                </NavLink>
                <NavLink href="/nhat-ky" className="hover:text-ink transition-colors">
                  {lang === 'vi' ? 'Nhật ký Tarot & Vận hạn' : 'Journal'}
                </NavLink>
                {currentUser?.role === 'admin' && (
                  <NavLink href="/admin" className="hover:text-ink transition-colors">
                    {lang === 'vi' ? 'Quản trị' : 'Admin'}
                  </NavLink>
                )}
              </div>
            </div>
          </footer>
        </div>

        <AiSidepanel />
      </div>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'vi' ? 'Hồ sơ cá nhân và tùy chọn' : 'Personal Profile and Settings'}
        >
          <div className="w-full max-w-md bg-bg text-ink h-full overflow-y-auto border-l border-hairline p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-hairline">
              <h2 className="font-heading text-xl font-semibold">
                {lang === 'vi' ? 'Hồ sơ & Tùy chọn' : 'Profile & Preferences'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={lang === 'vi' ? 'Đóng bảng hồ sơ' : 'Close profile panel'}
                className="p-2 rounded-md hover:bg-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <section className="space-y-3 pb-5 border-b border-hairline">
              {authStatus === 'checking' ? (
                <div className="flex items-center justify-between animate-pulse">
                  <div className="space-y-1.5">
                    <div className="h-4 w-32 rounded bg-surface-elevated" />
                    <div className="h-3 w-48 rounded bg-surface-elevated" />
                  </div>
                  <div className="h-7 w-24 rounded bg-surface-elevated" />
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {currentUser
                        ? currentUser.displayName || currentUser.email
                        : lang === 'vi'
                          ? 'Chế độ Khách (Guest)'
                          : 'Guest Mode'}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {currentUser
                        ? `${userRole === 'admin' ? 'Admin' : 'User'} · ${currentUser.email}`
                        : lang === 'vi'
                          ? 'Trải nghiệm trọn vẹn cả 5 bộ môn không cần đăng nhập; đăng nhập để lưu hồ sơ và nhật ký cá nhân.'
                          : 'Full access to all 5 disciplines without signing in; sign in to save your profiles and journals.'}
                    </p>
                  </div>
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-hairline hover:bg-surface inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{lang === 'vi' ? 'Đăng xuất' : 'Sign out'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        openAuthModal();
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>
                        {authMode === 'oidc'
                          ? lang === 'vi'
                            ? 'Đăng nhập SSO'
                            : 'Sign In with SSO'
                          : lang === 'vi'
                            ? 'Đăng nhập / Đăng ký'
                            : 'Sign In / Register'}
                      </span>
                    </button>
                  )}
                </div>
              )}
              {authError && <p className="text-xs text-accent">{authError}</p>}
            </section>

            <section className="grid grid-cols-2 gap-3 pb-5 border-b border-hairline">
              <div>
                <p className="text-xs text-muted mb-1.5">
                  {lang === 'vi' ? 'Ngôn ngữ giao diện' : 'Interface Language'}
                </p>
                <div className="flex rounded-md border border-hairline overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setLang('vi')}
                    className={`flex-1 py-1.5 font-medium cursor-pointer ${
                      lang === 'vi' ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'
                    }`}
                  >
                    Tiếng Việt
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`flex-1 py-1.5 font-medium cursor-pointer ${
                      lang === 'en' ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted mb-1.5">
                  {lang === 'vi' ? 'Giọng văn luận giải' : 'Reading Tone'}
                </p>
                <div className="flex rounded-md border border-hairline overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setReadingMode('psychology')}
                    className={`flex-1 py-1.5 font-medium cursor-pointer ${
                      readingMode === 'psychology' ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'
                    }`}
                  >
                    {lang === 'vi' ? 'Ngắn gọn' : 'Concise'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingMode('academic')}
                    className={`flex-1 py-1.5 font-medium cursor-pointer ${
                      readingMode === 'academic' ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'
                    }`}
                  >
                    {lang === 'vi' ? 'Chi tiết' : 'Detailed'}
                  </button>
                </div>
              </div>
            </section>

            <form onSubmit={handleApplyProfile} className="space-y-4">
              <h3 className="font-heading text-base font-semibold">
                {lang === 'vi' ? 'Thông số sinh đồng bộ 5 hệ thống' : 'Unified Birth Parameters'}
              </h3>

              <div>
                <label htmlFor="profile-name" className="block text-xs text-muted mb-1">
                  {lang === 'vi' ? 'Tên hiển thị / Biệt danh' : 'Display Name'}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-md bg-surface border border-hairline text-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="profile-date" className="block text-xs text-muted mb-1">
                    {lang === 'vi' ? 'Ngày sinh (Dương lịch)' : 'Birth Date (Solar)'}
                  </label>
                  <input
                    id="profile-date"
                    type="date"
                    required
                    value={draft.birthDate}
                    onChange={(e) => setDraft((p) => ({ ...p, birthDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-data tabular-nums rounded-md bg-surface border border-hairline text-ink focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label htmlFor="profile-gender" className="block text-xs text-muted mb-1">
                    {lang === 'vi' ? 'Giới tính (Âm Dương)' : 'Gender (Yin/Yang)'}
                  </label>
                  <SelectField
                    id="profile-gender"
                    size="md"
                    value={draft.gender}
                    onChange={(val) => setDraft((p) => ({ ...p, gender: val as 'male' | 'female' }))}
                    options={[
                      { value: 'female', label: lang === 'vi' ? 'Nữ' : 'Female' },
                      { value: 'male', label: lang === 'vi' ? 'Nam' : 'Male' },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="profile-time" className="text-xs text-muted">
                    {lang === 'vi' ? 'Giờ sinh (24h)' : 'Birth Time (24h)'}
                  </label>
                  <ToggleSwitch
                    size="sm"
                    checked={!draft.birthTimeKnown}
                    onChange={(checked) =>
                      setDraft((p) => ({
                        ...p,
                        birthTimeKnown: !checked,
                        birthTime: checked ? null : p.birthTime || '09:30',
                      }))
                    }
                    label={lang === 'vi' ? 'Không rõ giờ sinh' : 'Birth time unknown'}
                  />
                </div>
                {draft.birthTimeKnown && (
                  <input
                    id="profile-time"
                    type="time"
                    value={draft.birthTime ?? '09:30'}
                    onChange={(e) => setDraft((p) => ({ ...p, birthTime: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-data tabular-nums rounded-md bg-surface border border-hairline text-ink focus:outline-none focus:border-accent"
                  />
                )}
              </div>

              <div>
                <label htmlFor="profile-city" className="block text-xs text-muted mb-1">
                  {lang === 'vi' ? 'Nơi sinh (tính Giờ Mặt Trời Thực & Nhà)' : 'Birth Place (Solar Time & Houses)'}
                </label>
                <SelectField
                  id="profile-city"
                  size="md"
                  value={
                    CITY_PRESETS.find(
                      (c) => Math.abs(c.latitude - draft.latitude) < 0.05 && Math.abs(c.longitude - draft.longitude) < 0.05,
                    )?.id ?? CITY_PRESETS[0].id
                  }
                  onChange={handleCitySelect}
                  options={CITY_PRESETS.map((city) => ({
                    value: city.id,
                    label: `${lang === 'vi' ? city.nameVi : city.nameEn} (UTC${city.timezoneOffset >= 0 ? '+' : ''}${city.timezoneOffset})`,
                  }))}
                />
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <div>
                    <label htmlFor="profile-lat" className="block text-[11px] text-muted mb-1">
                      Lat (°)
                    </label>
                    <NumberStepper
                      id="profile-lat"
                      ariaLabel="Latitude"
                      value={draft.latitude}
                      step={0.1}
                      min={-90}
                      max={90}
                      onChange={(val) => setDraft((p) => ({ ...p, latitude: val }))}
                      className="w-full justify-between"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-lon" className="block text-[11px] text-muted mb-1">
                      Lon (°)
                    </label>
                    <NumberStepper
                      id="profile-lon"
                      ariaLabel="Longitude"
                      value={draft.longitude}
                      step={0.1}
                      min={-180}
                      max={180}
                      onChange={(val) => setDraft((p) => ({ ...p, longitude: val }))}
                      className="w-full justify-between"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-tz" className="block text-[11px] text-muted mb-1">
                      UTC
                    </label>
                    <NumberStepper
                      id="profile-tz"
                      ariaLabel="Timezone offset"
                      value={draft.timezoneOffset}
                      step={0.5}
                      min={-12}
                      max={14}
                      onChange={(val) => setDraft((p) => ({ ...p, timezoneOffset: val }))}
                      className="w-full justify-between"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 text-sm font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 cursor-pointer"
                >
                  {lang === 'vi' ? 'Áp dụng ngay' : 'Apply Profile'}
                </button>
                {currentUser && (
                  <button
                    type="button"
                    onClick={handleSaveToCloud}
                    className="py-2.5 px-3 text-sm font-medium rounded-md border border-hairline bg-surface hover:bg-surface-elevated inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{lang === 'vi' ? 'Lưu hồ sơ' : 'Save'}</span>
                  </button>
                )}
              </div>

              {saveMessage && <p className="text-xs text-accent">{saveMessage}</p>}
            </form>

            {savedProfiles.length > 0 && (
              <section className="space-y-2 pt-4 border-t border-hairline">
                <h3 className="text-xs font-medium text-muted">
                  {lang === 'vi' ? 'Hồ sơ đã lưu' : 'Saved Profiles'}
                </h3>
                <div className="space-y-2">
                  {savedProfiles.map((prof) => (
                    <div
                      key={prof.id}
                      className="flex items-center justify-between p-2.5 rounded-md bg-surface border border-hairline text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProfile(prof);
                          setDraft(prof);
                          setDrawerOpen(false);
                        }}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <p className="font-medium text-ink">{prof.name}</p>
                        <p className="text-muted font-data tabular-nums">
                          {prof.birthDate} {prof.birthTime ?? ''} · {prof.birthPlace}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedProfile(prof.id)}
                        aria-label={`Delete ${prof.name}`}
                        className="p-1.5 text-muted hover:text-accent cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="pt-4 border-t border-hairline space-y-2 text-sm">
              <NavLink
                href="/so-sanh"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2.5 py-2 px-3 rounded-md hover:bg-surface"
              >
                <Compass className="w-4 h-4 text-accent" />
                <span>{lang === 'vi' ? 'Soi chiếu Song hệ & Dò giờ sinh' : 'Cross-System & Rectification'}</span>
              </NavLink>
              <NavLink
                href="/nhat-ky"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2.5 py-2 px-3 rounded-md hover:bg-surface"
              >
                <BookOpen className="w-4 h-4 text-accent" />
                <span>{lang === 'vi' ? 'Nhật ký Tarot & Vận hạn' : 'Tarot & Destiny Journal'}</span>
              </NavLink>
              {currentUser?.role === 'admin' && (
                <NavLink
                  href="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 py-2 px-3 rounded-md hover:bg-surface"
                >
                  <Database className="w-4 h-4 text-accent" />
                  <span>{lang === 'vi' ? 'Quản trị' : 'Admin'}</span>
                </NavLink>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
