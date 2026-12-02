'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {  Check, Languages } from 'lucide-react';
import { type Locale, locales, localeNames, localeFlags } from '@/i18n/config';
import { useLocale } from '@/hooks/use-locale';
import { removeLocaleFromPathname } from '@/i18n/locale';
import { cn } from '@/lib/utils';

export function LanguageSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentLocale = useLocale();

  const handleLocaleChange = (locale: Locale) => {
    if (locale === currentLocale) return;
    
    // Remove current locale from pathname and add new locale
    const pathnameWithoutLocale = removeLocaleFromPathname(pathname);
    const newPath = `/${locale}${pathnameWithoutLocale}`;
    
    // Preserve search parameters (e.g., ?token=...)
    const searchParamsString = searchParams.toString();
    const finalPath = searchParamsString ? `${newPath}?${searchParamsString}` : newPath;
    
    router.push(finalPath);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="h-8 px-2 hover:bg-accent hover:text-accent-foreground flex items-center gap-1"
        >
          <Languages className="h-4 w-4 mr-1" />
          <span className="text-base leading-none">{localeFlags[currentLocale]}</span>
          <span className="text-xs font-medium uppercase">{currentLocale}</span>
          <span className="sr-only">Change language</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Language / Idioma
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {locales.map((locale) => {
          const isSelected = currentLocale === locale;
          return (
            <DropdownMenuItem
              key={locale}
              onClick={() => handleLocaleChange(locale)}
              className={cn(
                "flex items-center gap-3 cursor-pointer px-3 py-2",
                isSelected && "bg-accent text-accent-foreground"
              )}
            >
              <span className="text-base leading-none">{localeFlags[locale]}</span>
              <span className="flex-1 text-sm font-medium">{localeNames[locale]}</span>
              {isSelected && (
                <Check className="h-4 w-4 text-primary" />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}