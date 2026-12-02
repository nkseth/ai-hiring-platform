'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { locales } from '@/i18n/config';
import { useTranslation } from '@/components/providers/i18n-provider';

type BreadcrumbItem = {
  title: string;
  link: string;
};

// Helper function to create breadcrumb mappings based on sidebar routes
const createRouteMapping = (t: any): Record<string, BreadcrumbItem[]> => ({
  // Dashboard routes
  '/dashboard': [{ title: t('breadcrumbs.dashboard'), link: '/dashboard' }],
  '/dashboard/overview': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.overview'), link: '/dashboard/overview' }
  ],
  
  // Organization routes
  '/dashboard/organization': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.organization'), link: '/dashboard/organization' }
  ],
  '/dashboard/organization/details': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.organization'), link: '/dashboard/organization' },
    { title: t('breadcrumbs.details'), link: '/dashboard/organization/details' }
  ],
  '/dashboard/organization/members': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.organization'), link: '/dashboard/organization' },
    { title: t('breadcrumbs.members'), link: '/dashboard/organization/members' }
  ],
  '/dashboard/organization/invites': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.organization'), link: '/dashboard/organization' },
    { title: t('breadcrumbs.invites'), link: '/dashboard/organization/invites' }
  ],
  
  // Hiring Flow routes
  '/dashboard/hiring-flow': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.hiringFlow'), link: '/dashboard/hiring-flow' }
  ],
  
  // Jobs routes
  '/dashboard/jobs': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.jobs'), link: '/dashboard/jobs' }
  ],
  
  // Assessment routes
  '/dashboard/assessments': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.assessments'), link: '/dashboard/assessments' }
  ],
  '/dashboard/questions': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.questions'), link: '/dashboard/questions' }
  ],
  
  // Interview routes
  '/dashboard/interview': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.interview'), link: '/dashboard/interview' }
  ],
  '/dashboard/integrations': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.integrations'), link: '/dashboard/integrations' }
  ],
  
  // Billing routes (for creators)
  '/dashboard/billing': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.billing'), link: '/dashboard/billing' }
  ],
  '/dashboard/billing/details': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.billing'), link: '/dashboard/billing' },
    { title: t('breadcrumbs.details'), link: '/dashboard/billing/details' }
  ],
  '/dashboard/billing/subscriptions': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.billing'), link: '/dashboard/billing' },
    { title: t('breadcrumbs.subscriptions'), link: '/dashboard/billing/subscriptions' }
  ],
  '/dashboard/billing/credit-history': [
    { title: t('breadcrumbs.dashboard'), link: '/dashboard' },
    { title: t('breadcrumbs.billing'), link: '/dashboard/billing' },
    { title: t('breadcrumbs.creditHistory'), link: '/dashboard/billing/credit-history' }
  ],
  
  // Join Organization route
  '/join-organization': [
    { title: t('breadcrumbs.joinOrganization'), link: '/join-organization' }
  ],
});

export function useBreadcrumbs() {
  const pathname = usePathname();
  const { t } = useTranslation();

  const breadcrumbs = useMemo(() => {
    // Remove locale from pathname for breadcrumb processing
    const segments = pathname.split('/').filter(Boolean);
    
    // Check if first segment is a locale and remove it
    const isLocaleFirst = segments.length > 0 && locales.includes(segments[0] as any);
    const pathSegments = isLocaleFirst ? segments.slice(1) : segments;
    const localizedPathname = `/${pathSegments.join('/')}`;

    // Create route mapping with current translations
    const routeMapping = createRouteMapping(t);

    // Check if we have a custom mapping for this path (without locale)
    if (routeMapping[localizedPathname]) {
      // Return custom mapping without locale (LocaleLink will add it)
      return routeMapping[localizedPathname];
    }

    // If no exact match, fall back to generating breadcrumbs from the path (excluding locale)
    // Use translation keys when possible, otherwise capitalize the segment
    return pathSegments.map((segment, index) => {
      const path = `/${pathSegments.slice(0, index + 1).join('/')}`;
      
      // Try to get translation for common segments
      const segmentKey = segment.replace('-', '');
      let title = segment.charAt(0).toUpperCase() + segment.slice(1).replace('-', ' ');
      
      // Check if we have a breadcrumb translation for this segment
      try {
        const translatedTitle = t(`breadcrumbs.${segmentKey}`);
        if (translatedTitle && translatedTitle !== `breadcrumbs.${segmentKey}`) {
          title = translatedTitle;
        }
      } catch {
        // If translation fails, use the capitalized segment
      }
      
      return {
        title,
        link: path
      };
    });
  }, [pathname, t]);

  return breadcrumbs;
}
