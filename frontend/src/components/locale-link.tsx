'use client';

import Link from 'next/link';
import { useLocale } from '@/hooks/use-locale';
import { forwardRef } from 'react';

interface LocaleLinkProps extends Omit<React.ComponentProps<typeof Link>, 'href'> {
  href: string;
}

/**
 * Locale-aware Link component that automatically prefixes paths with the current locale
 */
export const LocaleLink = forwardRef<HTMLAnchorElement, LocaleLinkProps>(
  ({ href, ...props }, ref) => {
    const locale = useLocale();
    
    // Don't modify external links or links that already have locale
    if (href.startsWith('http') || href.startsWith(`/${locale}/`)) {
      return <Link ref={ref} href={href} {...props} />;
    }
    
    // Add locale prefix to internal links
    const localizedHref = `/${locale}${href.startsWith('/') ? href : `/${href}`}`;
    
    return <Link ref={ref} href={localizedHref} {...props} />;
  }
);

LocaleLink.displayName = 'LocaleLink';