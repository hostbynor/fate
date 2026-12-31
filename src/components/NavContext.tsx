'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { normalizeAppPath, type AppRoute } from '../lib/routes.ts';

interface NavContextValue {
  pathname: AppRoute;
  navigate: (href: string) => void;
}

const NavContext = createContext<NavContextValue | null>(null);

export function NavProvider({
  initialPath,
  children,
}: {
  initialPath: AppRoute;
  children: React.ReactNode;
}) {
  const [pathname, setPathname] = useState<AppRoute>(initialPath);

  useEffect(() => {
    const handlePopState = () => {
      const next = normalizeAppPath(window.location.pathname) ?? '/';
      setPathname(next);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((href: string) => {
    const [rawPath, hash] = href.split('#');
    const targetPath = normalizeAppPath(rawPath || '/');
    if (!targetPath) {
      window.location.assign(href);
      return;
    }

    const nextUrl = hash ? `${targetPath}#${hash}` : targetPath;
    if (window.location.pathname + window.location.hash !== nextUrl) {
      window.history.pushState({ path: targetPath }, '', nextUrl);
    }

    setPathname(targetPath);

    if (hash) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return (
    <NavContext.Provider value={{ pathname, navigate }}>
      {children}
    </NavContext.Provider>
  );
}

export function useNav(): NavContextValue {
  const ctx = useContext(NavContext);
  if (!ctx) {
    throw new Error('useNav must be used inside NavProvider');
  }
  return ctx;
}

export function NavLink({
  href,
  onClick,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { navigate } = useNav();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    navigate(href);
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
