'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronRight } from 'lucide-react';

export function AppSidebarSkeleton() {
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';
  
  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader>
        {/* Organization Switcher Skeleton */}
        <div className="flex items-center gap-2 p-2">
          <Skeleton className="h-8 w-8 rounded-md" />
          {!isCollapsed && (
            <>
              <div className="flex-1 space-y-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-4" />
            </>
          )}
        </div>
      </SidebarHeader>
      
      <SidebarContent className='overflow-x-hidden overflow-y-hidden'>
        <ScrollArea className='h-full'>
          {/* Workspace Group */}
          <SidebarGroup>
            <SidebarGroupLabel>
              {!isCollapsed && <Skeleton className="h-3 w-20" />}
            </SidebarGroupLabel>
            <SidebarMenu>
              {/* Dashboard */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-20" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>

          {/* Hiring Pipeline Group */}
          <SidebarGroup>
            <SidebarGroupLabel>
              {!isCollapsed && <Skeleton className="h-3 w-28" />}
            </SidebarGroupLabel>
            <SidebarMenu>
              {/* Hiring Flow */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-20" />}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Assessment Management (collapsible) */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <>
                      <Skeleton className="h-4 flex-1 max-w-[100px]" />
                      <ChevronRight className='h-4 w-4 opacity-30 ml-auto' />
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Jobs */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-12" />}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Job Requests */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-24" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>

          {/* Candidate Management Group */}
          <SidebarGroup>
            <SidebarGroupLabel>
              {!isCollapsed && <Skeleton className="h-3 w-36" />}
            </SidebarGroupLabel>
            <SidebarMenu>
              {/* Screenings */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-28" />}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Interview Management (collapsible) */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <>
                      <Skeleton className="h-4 flex-1 max-w-[90px]" />
                      <ChevronRight className='h-4 w-4 opacity-30 ml-auto' />
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Bulk Actions */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-24" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>

          {/* Organization Group */}
          <SidebarGroup>
            <SidebarGroupLabel>
              {!isCollapsed && <Skeleton className="h-3 w-24" />}
            </SidebarGroupLabel>
            <SidebarMenu>
              {/* Organization (collapsible) */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <>
                      <Skeleton className="h-4 flex-1 max-w-[90px]" />
                      <ChevronRight className='h-4 w-4 opacity-30 ml-auto' />
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Billing (collapsible) */}
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <>
                      <Skeleton className="h-4 flex-1 max-w-[60px]" />
                      <ChevronRight className='h-4 w-4 opacity-30 ml-auto' />
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>

          {/* Admin Section */}
          <SidebarGroup>
            <SidebarGroupLabel>
              {!isCollapsed && <Skeleton className="h-3 w-16" />}
            </SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && (
                    <>
                      <Skeleton className="h-4 flex-1 max-w-[100px]" />
                      <ChevronRight className='h-4 w-4 opacity-30 ml-auto' />
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="opacity-50">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <Skeleton className="h-4 w-28" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </ScrollArea>
      </SidebarContent>

      {/* User Profile Footer Skeleton */}
      <SidebarFooter>
        {/* Upgrade Section Skeleton - Only show when expanded */}
        {!isCollapsed && (
          <div className="p-3 border rounded-lg bg-muted/20">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          </div>
        )}
        
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size='lg' className="opacity-50">
              {isCollapsed ? (
                // Collapsed state: only avatar
                <Skeleton className="h-8 w-8 rounded-lg" />
              ) : (
                // Expanded state: full user info
                <>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-lg" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-4" />
                </>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
