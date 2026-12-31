import type { FeatureTheme } from '../components/ThemeScope.tsx';

export type AppRoute =
  | '/'
  | '/tu-vi'
  | '/bat-tu'
  | '/ban-do-sao'
  | '/hoang-dao'
  | '/tarot'
  | '/so-sanh'
  | '/nhat-ky'
  | '/admin';

export const APP_ROUTES: readonly AppRoute[] = [
  '/',
  '/tu-vi',
  '/bat-tu',
  '/ban-do-sao',
  '/hoang-dao',
  '/tarot',
  '/so-sanh',
  '/nhat-ky',
  '/admin',
] as const;

const ROUTE_SET = new Set<string>(APP_ROUTES);

export function normalizeAppPath(rawPath: string): AppRoute | null {
  const withoutQueryOrHash = rawPath.split(/[?#]/)[0] ?? '/';
  const cleaned =
    withoutQueryOrHash.length > 1 && withoutQueryOrHash.endsWith('/')
      ? withoutQueryOrHash.slice(0, -1)
      : withoutQueryOrHash || '/';
  return ROUTE_SET.has(cleaned) ? (cleaned as AppRoute) : null;
}

export function getRouteTheme(route: AppRoute): FeatureTheme {
  if (route === '/ban-do-sao' || route === '/hoang-dao') {
    return 'celestial-indigo';
  }
  if (route === '/tarot') {
    return 'velvet-mystique';
  }
  return 'eastern';
}

export function isEasternThemeRoute(route: AppRoute): boolean {
  return getRouteTheme(route) === 'eastern';
}
