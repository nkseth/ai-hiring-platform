'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useLocale } from './use-locale';

/**
 * Custom hook for locale-aware navigation
 * Provides methods to navigate while preserving the current locale
 */
export function useLocaleRouter() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();

  /**
   * Navigate to a path with the current locale
   * @param path - The path to navigate to (without locale prefix)
   */
  const push = (path: string) => {
    const localePath = `/${locale}${path.startsWith('/') ? path : `/${path}`}`;
    router.push(localePath);
  };

  /**
   * Replace current path with a new path (with current locale)
   * @param path - The path to replace with (without locale prefix)
   */
  const replace = (path: string) => {
    const localePath = `/${locale}${path.startsWith('/') ? path : `/${path}`}`;
    router.replace(localePath);
  };

  /**
   * Navigate back in history
   */
  const back = () => {
    router.back();
  };

  /**
   * Navigate forward in history
   */
  const forward = () => {
    router.forward();
  };

  /**
   * Refresh the current page
   */
  const refresh = () => {
    router.refresh();
  };

  /**
   * Generate a locale-aware path
   * @param path - The path to make locale-aware
   */
  const getLocalePath = (path: string): string => {
    return `/${locale}${path.startsWith('/') ? path : `/${path}`}`;
  };

  /**
   * Check if a path is the current active path (ignoring locale)
   * @param path - The path to check
   */
  const isActive = (path: string): boolean => {
    // Remove locale from current pathname for comparison
    const currentPath = pathname.replace(`/${locale}`, '') || '/';
    const comparePath = path.startsWith('/') ? path : `/${path}`;
    return currentPath === comparePath;
  };

  /**
   * Check if current path includes a specific path segment
   * @param path - The path segment to check
   */
  const includes = (path: string): boolean => {
    const currentPath = pathname.replace(`/${locale}`, '') || '/';
    return currentPath.includes(path);
  };

  return {
    push,
    replace,
    back,
    forward,
    refresh,
    getLocalePath,
    isActive,
    includes,
    locale,
    pathname
  };
}