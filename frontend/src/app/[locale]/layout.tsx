import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/lib/font';
import ThemeProvider from '@/components/layout/ThemeToggle/theme-provider';
import { cn } from '@/lib/utils';
import { cookies } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import NextAuthSessionProvider from '@/sessionProvider';
import { getThemeClasses } from '@/components/layout/ThemeBody';
import { GoogleTagManager } from '@next/third-parties/google';
import { type Locale, locales, isRtlLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import { I18nProvider } from '@/components/providers/i18n-provider';

const META_THEME_COLORS = {
  light: '#ffffff',
  dark: '#09090b'
};

// Generate static params for all supported locales
export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: Locale }>;
}) {
  const resolvedParams = await params;
  const { locale } = resolvedParams;
  
  // Get dictionary for this locale (for future use)
  const dictionary = await getDictionary(locale);
  
  const cookieStore = await cookies();
  const activeThemeValue = cookieStore.get('active_theme')?.value;
  const isRtl = isRtlLocale(locale);

  return (
    <html lang={locale} dir={isRtl ? 'rtl' : 'ltr'} suppressHydrationWarning className={cn(fontVariables)}>
      <head>
        <meta name="theme-color" content={META_THEME_COLORS.light} />
        <meta name="msapplication-TileColor" content="#ffffff" />
        <meta name="msapplication-config" content="/favicon/browserconfig.xml" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.theme === 'dark' || ((!('theme' in localStorage) || localStorage.theme === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.querySelector('meta[name="theme-color"]').setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `
          }}
        />
      </head>
      <GoogleTagManager gtmId="G-MQ93528ZLE" />

      <body 
      suppressHydrationWarning
      className={getThemeClasses(activeThemeValue)}>
        <NextAuthSessionProvider>
          <NextTopLoader showSpinner={false} />
          <NuqsAdapter>
            <ThemeProvider
              attribute='class'
              defaultTheme='system'
              enableSystem
              disableTransitionOnChange
              enableColorScheme
            >
              <Providers activeThemeValue={activeThemeValue as string}>
                <I18nProvider dictionary={dictionary}>
                  <Toaster />
                  {children}
                </I18nProvider>
              </Providers>
            </ThemeProvider>
          </NuqsAdapter>
        </NextAuthSessionProvider>
      </body>
    </html>
  );
}