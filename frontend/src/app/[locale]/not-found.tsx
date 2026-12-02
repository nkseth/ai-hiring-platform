import { defaultLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';

export default async function NotFound() {
  // For not-found pages, we'll use the default locale
  // since params are not reliably available
  const locale = defaultLocale;
  const dictionary = await getDictionary(locale);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="mt-2 text-muted-foreground">
        {dictionary.errors?.notFound || 'Page not found'}
      </p>
    </div>
  );
}