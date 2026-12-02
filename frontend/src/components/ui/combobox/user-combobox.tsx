'use client';

import * as React from 'react';
import { Check, ChevronsUpDown, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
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
import { UserAvatarProfile } from '@/components/user-avatar-profile';

interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string | null;
  // Optional fields that might be present in API responses
  joid?: string;
  phone?: string;
  title?: string;
  role?: string;
  accountStatus?: boolean;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  claimed?: boolean;
  createdAt?: string;
}

interface UserResponse {
  data: User[];
}

interface UserComboboxProps {
  selectedUsers: User[];
  onSelectionChange: (users: User[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  maxSelections?: number;
  error?: boolean;
  disabled?: boolean;
  className?: string;
  fetchOptions: (search: string) => Promise<UserResponse>;
}

export function UserCombobox({
  selectedUsers = [],
  onSelectionChange,
  placeholder = 'Select users...',
  searchPlaceholder = 'Search users...',
  emptyText = 'No users found.',
  maxSelections,
  error = false,
  disabled = false,
  className,
  fetchOptions
}: UserComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [searchValue, setSearchValue] = React.useState('');
  const [users, setUsers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  // Debounce search to avoid too many API calls
  React.useEffect(() => {
    if (!searchValue.trim()) {
      setUsers([]);
      setFetchError(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      setLoading(true);
      setFetchError(false);

      fetchOptions(searchValue)
        .then((response) => {
          setUsers(response.data || []);
        })
        .catch(() => {
          setFetchError(true);
          setUsers([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchValue, fetchOptions]);

  // Reset when popover is opened
  React.useEffect(() => {
    if (open) {
      setSearchValue('');
      setUsers([]);
      setFetchError(false);
    }
  }, [open]);

  const isSelected = (user: User) => {
    const usersArray = Array.isArray(selectedUsers) ? selectedUsers : [];
    return usersArray.some(selected => selected.id === user.id);
  };

  const canAddMore = !maxSelections || (Array.isArray(selectedUsers) ? selectedUsers.length : 0) < maxSelections;

  const handleSelect = (user: User) => {
    const usersArray = Array.isArray(selectedUsers) ? selectedUsers : [];
    
    if (isSelected(user)) {
      // Remove user
      const newSelection = usersArray.filter(selected => selected.id !== user.id);
      onSelectionChange(newSelection);
    } else if (canAddMore) {
      // Add user
      const newSelection = [...usersArray, user];
      onSelectionChange(newSelection);
    }

    // Close the popover if we've reached maxSelections or if maxSelections is 1 (single select)
    if (maxSelections === 1) {
      setOpen(false);
    }
  };

  const handleRemoveUser = (userId: number, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const usersArray = Array.isArray(selectedUsers) ? selectedUsers : [];
    const newSelection = usersArray.filter(user => user.id !== userId);
    onSelectionChange(newSelection);
  };

  const getDisplayText = () => {
    const usersArray = Array.isArray(selectedUsers) ? selectedUsers : [];
    
    if (usersArray.length === 0) {
      return placeholder;
    }
    if (usersArray.length === 1) {
      const user = usersArray[0];
      return `${user.firstName} ${user.lastName}`;
    }
    return `${usersArray.length} users selected`;
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={triggerRef}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'w-full justify-between',
              error && 'border-destructive',
              className
            )}
            disabled={disabled}
          >
            <span className="truncate text-left">{getDisplayText()}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent 
          className="p-0" 
          align="start"
          style={{ width: triggerRef.current?.offsetWidth }}
        >
          <Command>
            <CommandInput
              placeholder={searchPlaceholder}
              value={searchValue}
              onValueChange={setSearchValue}
              aria-label="Search users"
            />
            <CommandList>
              {loading ? (
                <div className="flex items-center justify-center p-4 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </div>
              ) : fetchError ? (
                <div className="p-4 text-sm text-destructive">
                  Failed to load users. Please try again.
                </div>
              ) : (
                <>
                  {users.length > 0 && (
                    <CommandGroup>
                      {users.map((user) => {
                        const selected = isSelected(user);
                        const canSelect = canAddMore || selected;
                        
                        return (
                          <CommandItem
                            key={user.id}
                            value={`${user.firstName} ${user.lastName} ${user.email}`}
                            onSelect={() => canSelect && handleSelect(user)}
                            className={cn(
                              'flex items-center gap-2',
                              !canSelect && 'opacity-50 cursor-not-allowed'
                            )}
                            disabled={!canSelect}
                          >
                            <UserAvatarProfile
                              user={{
                                ...user,
                                avatar: user.avatar || null
                              }}
                              className="h-6 w-6 flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">
                                {user.firstName} {user.lastName}
                              </div>
                              <div className="text-sm text-muted-foreground truncate">
                                {user.email}
                              </div>
                              {user.title && (
                                <div className="text-xs text-muted-foreground/70 truncate">
                                  {user.title}
                                </div>
                              )}
                            </div>
                            <Check
                              className={cn(
                                'ml-auto h-4 w-4',
                                selected ? 'opacity-100' : 'opacity-0'
                              )}
                            />
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  )}

                  {/* Show empty state only when not loading and no search term */}
                  {!loading && !searchValue.trim() && (
                    <CommandEmpty>
                      Start typing to search users...
                    </CommandEmpty>
                  )}

                  {/* Show no results when search has results but no users found */}
                  {!loading && searchValue.trim() && users.length === 0 && !fetchError && (
                    <CommandEmpty>
                      {emptyText}
                    </CommandEmpty>
                  )}
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected users display */}
      {Array.isArray(selectedUsers) && selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-2 bg-muted rounded-md px-2 py-1 text-sm"
            >
              <UserAvatarProfile
                user={{
                  ...user,
                  avatar: user.avatar || null
                }}
                className="h-4 w-4 flex-shrink-0"
              />
              <span className="truncate max-w-32">
                {user.firstName} {user.lastName}
              </span>
              <button
                type="button"
                onClick={(e) => handleRemoveUser(user.id, e)}
                className="ml-1 rounded-full p-1 hover:bg-muted-foreground/20"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {maxSelections && (
        <div className="text-xs text-muted-foreground">
          {Array.isArray(selectedUsers) ? selectedUsers.length : 0} of {maxSelections} selected
        </div>
      )}
    </div>
  );
}
