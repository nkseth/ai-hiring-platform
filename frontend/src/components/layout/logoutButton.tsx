"use client";

import { Button } from '@/components/ui/button';
import { Loader2, LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const router = useLocaleRouter();
  const { t } = useTranslation();

  const handleLogout = async () => {
    setLoading(true);
    try {
  // Use redirect: false so we can programmatically navigate and ensure loading state clears
  await signOut({ callbackUrl: '/auth/sign-in', redirect: false });
  // navigate to sign-in page
  router.push('/auth/sign-in');
  toast.success(t('profile.userNav.logoutSuccess'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type='button'
      variant='ghost'
      size='sm'
      onClick={handleLogout}
      className='flex items-center gap-2'
      aria-label='Log out'
    >
      {loading ? (
        <Loader2 className='h-4 w-4 animate-spin' />
      ) : (
        <LogOut className='h-4 w-4' />
      )}
      <span>{t('profile.userNav.logout')}</span>
    </Button>
  );
}
