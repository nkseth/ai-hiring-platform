'use client';

import {
  Check,
  Search,
  Building2,
  Mail,
  Globe,
  Tag,
  ChevronsUpDown,
  Loader2,
  Crown,
  UserCog,
  User as UserIcon
} from 'lucide-react';
import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Organization } from '@/types';
import Image from 'next/image';
import { useTranslation } from '@/components/providers/i18n-provider';
import { useSession } from 'next-auth/react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';

export function OrgSwitcher({
  tenants,
  defaultTenant,
  onTenantSwitch,
  isSwitching: externalIsSwitching = false,
  switchingStatus: externalSwitchingStatus
}: {
  tenants: Organization[];
  defaultTenant: Organization | null;
  onTenantSwitch: (tenantId: Organization) => void;
  isSwitching?: boolean;
  switchingStatus?: string;
}) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const [open, setOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [internalIsSwitching, setInternalIsSwitching] = React.useState(false);
  const [switchingStatus, setSwitchingStatus] = React.useState('');

  // Use external isSwitching if provided, otherwise use internal state
  const isSwitching = externalIsSwitching || internalIsSwitching;
  const currentStatus = externalSwitchingStatus || switchingStatus || 'Switching organization...';

  // Prevent closing modal during switching
  const handleOpenChange = (newOpen: boolean) => {
    // Only allow closing if not currently switching
    if (!isSwitching) {
      setOpen(newOpen);
      if (!newOpen) {
        setSearchQuery('');
      }
    }
  };

  const handleTenantSwitch = async (tenant: Organization) => {
    setInternalIsSwitching(true);
    try {
      await onTenantSwitch(tenant);
      // Auto-close modal after successful switch
      setTimeout(() => {
        setOpen(false);
        setSearchQuery('');
      }, 300); // Small delay for smooth transition
    } catch (error) {
      // Keep modal open on error so user can retry
      console.error('Organization switch failed:', error);
    } finally {
      setInternalIsSwitching(false);
    }
  };

  const filteredTenants = React.useMemo(() => {
    if (!searchQuery) return tenants;
    return tenants.filter(
      (tenant) =>
        tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.domain?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.industry?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [tenants, searchQuery]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (!defaultTenant) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <SidebarMenuButton
                size='lg'
                className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
              >
                <div className='flex aspect-square size-8 items-center justify-center rounded-lg'>
                  <Image
                    src='/hireflow.png'
                    alt='HIREFLOW Logo'
                    width={32}
                    height={32}
                    className='object-contain' />
                </div>
                <div className='flex flex-col gap-0.5 leading-none'>
                  <span className='font-semibold'>hireflow.example.com</span>
                  <span className='text-muted-foreground'>
                    {t('organizations.switcher.selectOrganization')}
                  </span>
                </div>
                <ChevronsUpDown className='ml-auto' />
              </SidebarMenuButton>
            </DialogTrigger>
            <DialogContent 
              className='max-h-[80vh] max-w-2xl'
              onInteractOutside={(e) => {
                if (isSwitching) e.preventDefault();
              }}
              onEscapeKeyDown={(e) => {
                if (isSwitching) e.preventDefault();
              }}
            >
              <DialogHeader>
                <DialogTitle>{t('organizations.switcher.selectOrganization')}</DialogTitle>
              </DialogHeader>
              <div className='flex flex-col gap-4'>
                <div className='relative'>
                  <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform' />
                  <Input
                    placeholder={t('organizations.switcher.searchOrganizations')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className='pl-10'
                  />
                </div>
                <ScrollArea className='h-[400px]'>
                  <div className='space-y-2 pr-4'>
                    {filteredTenants.length > 0 ? (
                      filteredTenants.map((tenant) => (
                        <div
                          key={tenant.id}
                          className={`hover:bg-muted/50 cursor-pointer rounded-lg border p-4 transition-colors ${isSwitching ? 'opacity-50 pointer-events-none' : ''
                            }`}
                          onClick={() => !isSwitching && handleTenantSwitch(tenant)}
                        >
                          <div className='flex items-start gap-3'>
                            <Avatar className='h-12 w-12'>
                              <AvatarImage
                                src={tenant.avatar || '/placeholder.svg'}
                                alt={tenant.name}
                              />
                              <AvatarFallback className='bg-primary text-primary-foreground'>
                                {getInitials(tenant.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className='min-w-0 flex-1'>
                              <div className='mb-1 flex items-center gap-2'>
                                <h3 className='truncate text-sm font-semibold'>
                                  {tenant.name}
                                </h3>
                                {isSwitching && (
                                  <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />
                                )}
                                {tenant.verified && (
                                  <Badge
                                    variant='secondary'
                                    className='bg-green-100 text-xs text-green-800'
                                  >
                                    {t('organizations.switcher.verified')}
                                  </Badge>
                                )}
                                {tenant.isActive && (
                                  <Badge variant='outline' className='text-xs'>
                                    {t('organizations.status.active')}
                                  </Badge>
                                )}
                              </div>
                              {tenant.description && (
                                <p className='text-muted-foreground mb-2 line-clamp-2 text-xs'>
                                  {tenant.description}
                                </p>
                              )}
                              <div className='text-muted-foreground grid grid-cols-2 gap-2 text-xs'>
                                <div className='flex items-center gap-1'>
                                  <Mail className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.email}
                                  </span>
                                </div>
                                <div className='flex items-center gap-1'>
                                  <Globe className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.domain}
                                  </span>
                                </div>
                                <div className='flex items-center gap-1'>
                                  <Tag className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.category}
                                  </span>
                                </div>
                                <div className='flex items-center gap-1'>
                                  <Building2 className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.industry}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className='text-muted-foreground py-8 text-center'>
                        {searchQuery
                          ? t('organizations.switcher.noOrganizationsFoundSearch')
                          : t('organizations.switcher.noOrganizationsAvailable')}
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </DialogContent>
          </Dialog>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <SidebarMenuButton
              size='lg'
              className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
              disabled={isSwitching}
            >
              {isSwitching ? (
                <div className='bg-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg'>
                  <Loader2 className='size-4 animate-spin' />
                </div>
              ) : (
                <div className='flex aspect-square size-8 items-center justify-center rounded-lg'>
                  <Image
                    src='/hireflow.png'
                    alt='HIREFLOW logo'
                    width={32}
                    height={32}
                    className='object-contain'
                  />
                </div>
              )}
              <div className='flex flex-col gap-0.5 leading-none min-w-0'>
                <span className='font-semibold'>hireflow.example.com</span>
                <div className='flex items-center gap-1.5 min-w-0'>
                  <span className='truncate'>{defaultTenant.name}</span>
                  {session?.user?.currentOrgRoles?.isCreator ? (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Crown className='h-3.5 w-3.5 shrink-0 text-amber-500' />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Creator</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : session?.user?.currentOrgRoles?.isMaintainer ? (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <UserCog className='h-3.5 w-3.5 shrink-0 text-blue-500' />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Maintainer</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <UserIcon className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Member</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
              </div>
              {isSwitching ? (
                <Loader2 className='ml-auto size-4 animate-spin' />
              ) : (
                <ChevronsUpDown className='ml-auto' />
              )}
            </SidebarMenuButton>
          </DialogTrigger>
          <DialogContent 
            className='max-h-[80vh] max-w-2xl'
            onInteractOutside={(e) => {
              if (isSwitching) e.preventDefault();
            }}
            onEscapeKeyDown={(e) => {
              if (isSwitching) e.preventDefault();
            }}
          >
            {isSwitching && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center rounded-lg">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm font-medium">{currentStatus}</p>
                  <p className="text-xs text-muted-foreground">Please wait while we update your workspace</p>
                </div>
              </div>
            )}
            <DialogHeader>
              <DialogTitle>{t('organizations.switcher.switchOrganization')}</DialogTitle>
            </DialogHeader>
            <div className='flex flex-col space-y-4'>
              <div className='bg-muted/50 border-primary/20 rounded-lg border-2 p-4'>
                <div className='mb-2 flex items-center gap-2'>
                  <Check className='text-primary h-4 w-4' />
                  <span className='text-primary text-sm font-medium'>
                    {t('organizations.switcher.currentOrganization')}
                  </span>
                </div>
                <div className='flex items-start gap-3'>
                  <Avatar className='h-12 w-12'>
                    <AvatarImage
                      src={defaultTenant.avatar || '/placeholder.svg'}
                      alt={defaultTenant.name}
                    />
                    <AvatarFallback className='bg-primary text-primary-foreground'>
                      {getInitials(defaultTenant.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0 flex-1'>
                    <div className='mb-1 flex items-center gap-2'>
                      <h3 className='truncate text-sm font-semibold'>
                        {defaultTenant.name}
                      </h3>
                      {defaultTenant.verified && (
                        <Badge
                          variant='secondary'
                          className='bg-green-100 text-xs text-green-800'
                        >
                          {t('organizations.switcher.verified')}
                        </Badge>
                      )}
                      {defaultTenant.isActive && (
                        <Badge variant='outline' className='text-xs'>
                          {t('organizations.status.active')}
                        </Badge>
                      )}
                    </div>
                    {defaultTenant.description && (
                      <p className='text-muted-foreground mb-2 line-clamp-2 text-xs'>
                        {defaultTenant.description}
                      </p>
                    )}
                    <div className='text-muted-foreground grid grid-cols-2 gap-2 text-xs'>
                      <div className='flex items-center gap-1'>
                        <Mail className='h-3 w-3' />
                        <span className='truncate'>{defaultTenant.email}</span>
                      </div>
                      <div className='flex items-center gap-1'>
                        <Globe className='h-3 w-3' />
                        <span className='truncate'>{defaultTenant.domain}</span>
                      </div>
                      <div className='flex items-center gap-1'>
                        <Tag className='h-3 w-3' />
                        <span className='truncate'>
                          {defaultTenant.category}
                        </span>
                      </div>
                      <div className='flex items-center gap-1'>
                        <Building2 className='h-3 w-3' />
                        <span className='truncate'>
                          {defaultTenant.industry}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className='relative'>
                <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform' />
                <Input
                  placeholder={t('organizations.switcher.searchOtherOrganizations')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className='pl-10'
                />
              </div>

              <ScrollArea className='h-[300px]'>
                <div className='space-y-2 pr-4'>
                  {filteredTenants.filter(
                    (tenant) => tenant.id !== defaultTenant.id
                  ).length > 0 ? (
                    filteredTenants
                      .filter((tenant) => tenant.id !== defaultTenant.id)
                      .map((tenant) => (
                        <div
                          key={tenant.id}
                          className={`hover:bg-muted/50 cursor-pointer rounded-lg border p-4 transition-colors ${
                            isSwitching ? 'opacity-50 pointer-events-none' : ''
                          }`}
                          onClick={() => !isSwitching && handleTenantSwitch(tenant)}
                        >
                          <div className='flex items-start gap-3'>
                            <Avatar className='h-12 w-12'>
                              <AvatarImage
                                src={tenant.avatar || '/placeholder.svg'}
                                alt={tenant.name}
                              />
                              <AvatarFallback className='bg-muted text-muted-foreground'>
                                {getInitials(tenant.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className='min-w-0 flex-1'>
                              <div className='mb-1 flex items-center gap-2'>
                                <h3 className='truncate text-sm font-semibold'>
                                  {tenant.name}
                                </h3>
                                {tenant.verified && (
                                  <Badge
                                    variant='secondary'
                                    className='bg-green-100 text-xs text-green-800'
                                  >
                                    Verified
                                  </Badge>
                                )}
                                {tenant.isActive && (
                                  <Badge variant='outline' className='text-xs'>
                                    Active
                                  </Badge>
                                )}
                              </div>
                              {tenant.description && (
                                <p className='text-muted-foreground mb-2 line-clamp-2 text-xs'>
                                  {tenant.description}
                                </p>
                              )}
                              <div className='text-muted-foreground grid grid-cols-2 gap-2 text-xs'>
                                <div className='flex items-center gap-1'>
                                  <Mail className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.email}
                                  </span>
                                </div>
                                <div className='flex items-center gap-1'>
                                  <Globe className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.domain}
                                  </span>
                                </div>
                                <div className='flex items-center gap-1'>
                                  <Tag className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.category}
                                  </span>
                                </div>
                                <div className='flex items-center gap-1'>
                                  <Building2 className='h-3 w-3' />
                                  <span className='truncate'>
                                    {tenant.industry}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className='text-muted-foreground py-8 text-center'>
                      {searchQuery
                        ? t('organizations.switcher.noOtherOrganizationsFound')
                        : t('organizations.switcher.noOtherOrganizationsAvailable')}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
