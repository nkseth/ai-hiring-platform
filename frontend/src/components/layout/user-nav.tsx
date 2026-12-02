'use client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { useRoleCheck } from '@/hooks/use-role-check';
import { signOut } from 'next-auth/react';
import { useSession } from 'next-auth/react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';
export function UserNav() {
  const { data } = useSession();
  const { t } = useTranslation();

  const user: any = data?.user;
  const localeRouter = useLocaleRouter();
  const { hasRole } = useRoleCheck();
  const isAdmin = hasRole('ADMIN');
    
  if (user) {
    return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' className='relative h-8 w-8 rounded-full'>
              <UserAvatarProfile user={user} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-56'
            align='end'
            sideOffset={10}
            forceMount
          >
            <DropdownMenuLabel className='font-normal'>
              <div className='flex flex-col space-y-1'>
                <p className='text-sm leading-none font-medium'>{user.name}</p>
                <p className='text-muted-foreground text-xs leading-none'>
                  {user.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className='cursor-pointer' 
              onClick={() => localeRouter.push('/dashboard/profile')}>
                {t('profile.userNav.profile')}
              </DropdownMenuItem>
              
             {isAdmin ? ( 
              <DropdownMenuItem className='cursor-pointer' 
              onClick={() => localeRouter.push('/dashboard/admin/settings')}>
                {t('profile.userNav.settings')}
              </DropdownMenuItem>
            ) : null}
             
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className='cursor-pointer text-destructive'
              onSelect={(event) => {
                event.preventDefault();
                signOut({
                  callbackUrl: '/auth/sign-in',
                  redirect: true
                });
              }}
            >
              {t('profile.userNav.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
    );
  }
}
