'use client';

import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { getRouteTheme, isEasternThemeRoute, type AppRoute } from '../lib/routes.ts';
import { NavLink, NavProvider, useNav } from './NavContext.tsx';
import { useAppContext } from './AppContext.tsx';
import { ThemeScope } from './ThemeScope.tsx';
import { AssistantProvider } from './AssistantContext.tsx';
import { SiteShell } from './SiteShell.tsx';
import { HomeView } from './HomeView.tsx';
import { ZiWeiView } from './ZiWeiView.tsx';
import { BaZiView } from './BaZiView.tsx';
import { WesternChartView } from './WesternChartView.tsx';
import { ZodiacView } from './ZodiacView.tsx';
import { TarotView } from './TarotView.tsx';
import { CrossSystemView } from './CrossSystemView.tsx';
import { JournalView } from './JournalView.tsx';
import { AdminKnowledgeView } from './AdminKnowledgeView.tsx';

function WorkspaceContent() {
  const { pathname } = useNav();
  const { authLoading, currentUser, lang } = useAppContext();
  const featureTheme = getRouteTheme(pathname);
  const showEasternToggle = isEasternThemeRoute(pathname);

  let view: React.ReactNode;
  switch (pathname) {
    case '/tu-vi':
      view = <ZiWeiView />;
      break;
    case '/bat-tu':
      view = <BaZiView />;
      break;
    case '/ban-do-sao':
      view = <WesternChartView />;
      break;
    case '/hoang-dao':
      view = <ZodiacView />;
      break;
    case '/tarot':
      view = <TarotView />;
      break;
    case '/so-sanh':
      view = <CrossSystemView />;
      break;
    case '/nhat-ky':
      view = <JournalView />;
      break;
    case '/admin':
      if (authLoading) {
        view = (
          <div className="py-16 space-y-4 animate-pulse" aria-busy="true">
            <div className="h-6 w-48 rounded bg-surface border border-hairline" />
            <div className="h-32 w-full rounded-lg bg-surface border border-hairline" />
          </div>
        );
      } else if (currentUser?.role !== 'admin') {
        view = (
          <div className="py-20 text-center space-y-4">
            <p className="font-data text-sm uppercase tracking-[0.2em] text-muted">404</p>
            <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-ink">
              {lang === 'vi' ? 'Không tìm thấy trang' : 'Page Not Found'}
            </h1>
            <p className="text-sm text-muted max-w-md mx-auto">
              {lang === 'vi'
                ? 'Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển.'
                : 'The page you are looking for does not exist or has been moved.'}
            </p>
            <div className="pt-2">
              <NavLink
                href="/"
                className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md bg-accent text-accent-ink hover:opacity-90"
              >
                {lang === 'vi' ? 'Quay về trang chủ' : 'Return Home'}
              </NavLink>
            </div>
          </div>
        );
      } else {
        view = <AdminKnowledgeView />;
      }
      break;
    case '/':
    default:
      view = <HomeView />;
      break;
  }

  return (
    <MotionConfig reducedMotion="user">
      <ThemeScope featureTheme={featureTheme}>
        <SiteShell showEasternToggle={showEasternToggle}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {view}
            </motion.div>
          </AnimatePresence>
        </SiteShell>
      </ThemeScope>
    </MotionConfig>
  );
}

export function MinhKinhWorkspace({ initialPath }: { initialPath: AppRoute }) {
  return (
    <NavProvider initialPath={initialPath}>
      <AssistantProvider>
        <WorkspaceContent />
      </AssistantProvider>
    </NavProvider>
  );
}
