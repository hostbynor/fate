'use client';

import React, { useEffect } from 'react';
import { useAppContext } from './AppContext.tsx';

export type FeatureTheme =
  | 'eastern'
  | 'celestial-indigo'
  | 'velvet-mystique';

export function ThemeScope({
  featureTheme,
  children,
}: {
  featureTheme: FeatureTheme;
  children: React.ReactNode;
}) {
  const { colorScheme } = useAppContext();

  const resolvedTheme =
    featureTheme === 'eastern'
      ? colorScheme === 'light'
        ? 'eastern-paper'
        : 'eastern-ink'
      : featureTheme === 'celestial-indigo'
        ? colorScheme === 'light'
          ? 'celestial-light'
          : 'celestial-indigo'
        : colorScheme === 'light'
          ? 'velvet-light'
          : 'velvet-mystique';

  useEffect(() => {
    if (document.documentElement.dataset.theme !== resolvedTheme) {
      document.documentElement.dataset.theme = resolvedTheme;
    }
    document.documentElement.style.colorScheme = colorScheme;
  }, [resolvedTheme, colorScheme]);

  return (
    <div
      data-theme={resolvedTheme}
      className="min-h-screen bg-bg text-ink transition-colors duration-150"
    >
      {children}
    </div>
  );
}
