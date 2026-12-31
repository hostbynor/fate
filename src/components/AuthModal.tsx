'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User, X } from 'lucide-react';
import { loginWithEmail, registerWithEmail, type SessionUser } from '../lib/auth-client.ts';
import type { Language } from '../engines/types.ts';

interface AuthModalProps {
  open: boolean;
  lang: Language;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: SessionUser) => void;
}

export function AuthModal({
  open,
  lang,
  initialMode = 'login',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'login'
          ? await loginWithEmail({ email, password })
          : await registerWithEmail({
              email,
              password,
              displayName: displayName.trim() || undefined,
            });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setPassword('');
      onSuccess(result.user);
      onClose();
    } catch {
      setError(
        lang === 'vi'
          ? 'Không thể kết nối máy chủ xác thực.'
          : 'Unable to reach authentication server.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'vi' ? 'Tài khoản Minh Kính' : 'Minh Kính Account'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-hairline bg-bg text-ink shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-surface/60">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-accent font-medium">
              {lang === 'vi' ? 'Tài khoản cá nhân' : 'Personal Account'}
            </p>
            <h2 className="font-heading text-xl font-semibold text-ink mt-0.5">
              {mode === 'login'
                ? lang === 'vi'
                  ? 'Đăng nhập Minh Kính'
                  : 'Sign In to Minh Kính'
                : lang === 'vi'
                  ? 'Tạo tài khoản cá nhân'
                  : 'Create Personal Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'vi' ? 'Đóng cửa sổ đăng nhập' : 'Close authentication dialog'}
            className="p-2 rounded-md text-muted hover:text-ink hover:bg-surface cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 rounded-md border border-hairline bg-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded font-medium cursor-pointer transition-colors ${
                mode === 'login' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {lang === 'vi' ? 'Đăng nhập' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded font-medium cursor-pointer transition-colors ${
                mode === 'register' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {lang === 'vi' ? 'Đăng ký mới' : 'Register'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-display-name" className="block text-xs text-muted mb-1">
                {lang === 'vi' ? 'Tên hiển thị' : 'Display Name'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={lang === 'vi' ? 'Ví dụ: Minh Anh' : 'e.g., Minh Anh'}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-surface border border-hairline text-ink focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs text-muted mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-surface border border-hairline text-ink focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs text-muted mb-1">
              {lang === 'vi' ? 'Mật khẩu' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : 1}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'register'
                    ? lang === 'vi'
                      ? 'Tối thiểu 8 ký tự'
                      : 'At least 8 characters'
                    : '••••••••'
                }
                className="w-full pl-9 pr-10 py-2 text-sm rounded-md bg-surface border border-hairline text-ink focus:outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-accent bg-surface border border-accent/40 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? lang === 'vi'
                ? 'Đang xử lý...'
                : 'Processing...'
              : mode === 'login'
                ? lang === 'vi'
                  ? 'Đăng nhập'
                  : 'Sign In'
                : lang === 'vi'
                  ? 'Tạo tài khoản & Đăng nhập'
                  : 'Create Account & Sign In'}
          </button>

          <div className="flex items-start gap-2 pt-2 border-t border-hairline text-[11px] text-muted leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <span>
              {lang === 'vi'
                ? 'Thông tin tài khoản được bảo mật riêng tư. Thông số lá số bạn đang xem sẽ được giữ nguyên sau khi đăng nhập.'
                : 'Your account details stay private and protected. Your active birth profile stays intact after signing in.'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
