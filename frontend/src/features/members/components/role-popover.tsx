'use client';

import * as React from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  getRoles,
  assignRoleToUser,
} from '@/lib/actions/rbac';
import { usePermissions } from '@/hooks/use-permissions';
import type { Member } from '@/types/member';

interface RolePopoverProps {
  member: Member;
}

interface RoleOption {
  id: number;
  name: string;
}

export function RolePopover({ member }: RolePopoverProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  const [open, setOpen] = React.useState(false);
  const [roles, setRoles] = React.useState<RoleOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const currentRoleId = member.user.rbacRole?.id;
  const isSelf = currentUserId === member.userId.toString();
  const isCreator = member.role?.isCreator;
  const { hasPermission } = usePermissions();
  const canAssignRoles = hasPermission('roles', 'write');

  // Display the role name from backend (which now always provides a fallback)
  const currentRoleName = member.user.rbacRole?.name
    || (isCreator ? 'Creator' : 'Member');

  React.useEffect(() => {
    if (open && roles.length === 0) {
      loadRoles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const loadRoles = async () => {
    setLoading(true);
    try {
      const result = await getRoles({ page: 1, pageSize: 100 });
      if (result?.data) {
        setRoles(result.data as RoleOption[]);
      }
    } catch {
      toast.error('Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (newRoleId: number) => {
    if (newRoleId === currentRoleId) {
      setOpen(false);
      return;
    }

    setSubmitting(true);
    try {
      // Backend uses upsert (@@unique([userId, tenantId])), so assigning
      // a new role atomically replaces the old one — no need to remove first.
      const result = await assignRoleToUser(member.userId, newRoleId);

      if (result.success) {
        toast.success(
          `Role changed to ${roles.find((r) => r.id === newRoleId)?.name}`
        );
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to assign role');
        setOpen(false);
      }
    } catch {
      toast.error('Failed to update role');
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (isCreator || isSelf || !canAssignRoles) {
    return (
      <Badge variant='secondary' className='text-xs font-normal'>
        {currentRoleName}
      </Badge>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          disabled={submitting}
          className='h-7 max-w-[160px] justify-between gap-1 px-2 text-xs font-normal'
        >
          {submitting ? (
            <Loader2 className='h-3 w-3 animate-spin' />
          ) : (
            <span className='truncate'>{currentRoleName}</span>
          )}
          <ChevronDown className='h-3 w-3 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-[220px] p-0' align='start'>
        <Command>
          <CommandInput placeholder='Search roles...' className='h-8' />
          {loading ? (
            <div className='flex items-center justify-center py-4'>
              <Loader2 className='h-4 w-4 animate-spin' />
            </div>
          ) : (
            <CommandList className='max-h-[200px]'>
              <CommandEmpty>No roles found</CommandEmpty>
              <CommandGroup>
                {roles.map((role) => (
                  <CommandItem
                    key={role.id}
                    value={role.name}
                    onSelect={() => handleSelect(role.id)}
                    disabled={submitting}
                    className='text-sm'
                  >
                    <Check
                      className={cn(
                        'mr-2 h-3.5 w-3.5 shrink-0',
                        role.id === currentRoleId ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <span className='truncate'>{role.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

