'use client';

import { 
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from '@/components/ui/sidebar';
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
import { Icons } from '@/components/icons';
import { SidebarUpgrade } from '@/components/sidebar-upgrade';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronsDown, LogOut, UserCircle } from 'lucide-react';
import { useLocaleRouter } from '@/hooks/use-locale-router';
import { useTranslation } from '@/components/providers/i18n-provider';
import { signOut } from 'next-auth/react';
import type { User } from '@/types';

interface AppSidebarFooterProps {
  user: User | undefined;
  isAdmin: boolean;
  shouldShowUpgrade: boolean;
}

export function AppSidebarFooter({
  user,
  isAdmin,
  shouldShowUpgrade,
}: AppSidebarFooterProps) {
  const localeRouter = useLocaleRouter();
  const { t } = useTranslation();

  return (
    <SidebarFooter>
      {shouldShowUpgrade && <SidebarUpgrade />}

      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size='lg'
                className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
              >
                {user && (
                  <UserAvatarProfile
                    className='h-8 w-8 rounded-lg'
                    showInfo
                    user={user}
                  />
                )}
                <ChevronsDown className='ml-auto size-4' />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className='w-56 rounded-lg'
              side='top'
              align='end'
              sideOffset={4}
            >
              <DropdownMenuLabel className='p-0 font-normal'>
                <div className='px-1 py-1.5'>
                  {user && (
                    <UserAvatarProfile
                      className='h-8 w-8 rounded-lg'
                      showInfo
                      user={user}
                    />
                  )}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <ScrollArea className='max-h-64'>
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => localeRouter.push('/dashboard/profile')}
                  >
                    <UserCircle className='mr-2 h-4 w-4' />
                    {t('sidebar.profile')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => localeRouter.push('/dashboard/organizations')}
                  >
                    <Icons.building />
                    {t('sidebar.myOrganizations')}
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem
                      onClick={() =>
                        localeRouter.push('/dashboard/admin/settings')
                      }
                    >
                      <Icons.settings />
                      {t('sidebar.settings')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
              </ScrollArea>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className='cursor-pointer text-red-600 focus:text-red-600'
                onSelect={(event) => {
                  event.preventDefault();
                  signOut({
                    callbackUrl: '/auth/sign-in',
                    redirect: true
                  });
                }}
              >
                <LogOut className='mr-2 h-4 w-4' />
                {t('sidebar.logOut')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}