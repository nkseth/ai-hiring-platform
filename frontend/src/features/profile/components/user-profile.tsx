'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSession } from 'next-auth/react';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { useTranslation } from '@/components/providers/i18n-provider';

export function UserProfile() {
  const { data: session } = useSession();
  const { t } = useTranslation();
  const user = session?.user;

  if (!user) {
    return null;
  }

  return (
    <div className='space-y-6'>
      <Card>
        <CardContent className='space-y-4'>
          <div className='flex items-center space-x-4'>
            <UserAvatarProfile user={user} className='h-20 w-20' />
            <div>
              <h2 className='text-2xl font-bold'>{user.name}</h2>
              <p className='text-muted-foreground'>{user.email}</p>
            </div>
          </div>

          <div className='grid gap-4 pt-4'>
            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <div>
                <label className='text-muted-foreground text-sm font-medium'>
                  {t('profile.fields.firstName')}
                </label>
                <p className='text-sm'>{user.firstName}</p>
              </div>
              <div>
                <label className='text-muted-foreground text-sm font-medium'>
                  {t('profile.fields.lastName')}
                </label>
                <p className='text-sm'>{user.lastName}</p>
              </div>
              <div>
                <label className='text-muted-foreground text-sm font-medium'>
                  {t('profile.fields.phone')}
                </label>
                <p className='text-sm'>{user.phone || t('profile.values.notProvided')}</p>
              </div>
              <div>
                <label className='text-muted-foreground text-sm font-medium'>
                  {t('profile.fields.title')}
                </label>
                <p className='text-sm'>{user.title || t('profile.values.notProvided')}</p>
              </div>
              <div>
                <label className='text-muted-foreground text-sm font-medium'>
                  {t('profile.fields.emailVerified')}
                </label>
                <p className='text-sm'>{user.emailVerified ? t('profile.values.yes') : t('profile.values.no')}</p>
              </div>
              <div>
                <label className='text-muted-foreground text-sm font-medium'>
                  {t('profile.fields.mobileVerified')}
                </label>
                <p className='text-sm'>{user.mobileVerified ? t('profile.values.yes') : t('profile.values.no')}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
