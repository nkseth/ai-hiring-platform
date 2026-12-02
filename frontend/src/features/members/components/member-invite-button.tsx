"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { inviteMember } from "@/lib/actions/member"
import { getRoles } from "@/lib/actions/rbac"
import type { Role } from "@/lib/actions/rbac"
import { UserPlus, Loader2, ChevronDown, Check } from "lucide-react"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { useTranslation } from "@/components/providers/i18n-provider"
import { cn } from "@/lib/utils"

const inviteSchema = z.object({
  email: z.string().min(1, 'Email address is required').refine(
    (val) => {
      const emails = val.split(',').map(e => e.trim()).filter(e => e);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emails.length > 0 && emails.every(e => emailRegex.test(e));
    },
    { message: 'Please enter valid email address(es)' }
  ),
})

type InviteFormData = z.infer<typeof inviteSchema>

interface RoleOption {
  id: number;
  name: string;
}

export function MemberInviteButton() {
  const [open, setOpen] = useState(false)
  const [roles, setRoles] = useState<RoleOption[]>([])
  const [loadingRoles, setLoadingRoles] = useState(false)
  const [selectedRole, setSelectedRole] = useState<RoleOption | null>({ id: -1, name: 'New Member' })
  const [rolePopoverOpen, setRolePopoverOpen] = useState(false)
  const router = useRouter()
  const { t } = useTranslation()

  const form = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    mode: 'onChange',
    defaultValues: {
      email: "",
    },
  })

  const { isSubmitting } = form.formState

  useEffect(() => {
    if (open && roles.length === 0) {
      loadRoles();
    }
  }, [open]);

  const loadRoles = async () => {
    setLoadingRoles(true);
    try {
      const result = await getRoles({ page: 1, pageSize: 100 });
      if (result?.data && Array.isArray(result.data)) {
        setRoles((result.data as Role[]).filter((r) => r.isActive && r.name !== 'Creator'));
      }
    } catch {
      toast.error('Failed to load roles');
    } finally {
      setLoadingRoles(false);
    }
  };

  const onSubmit = async (data: InviteFormData) => {
    try {
      const emails = data.email.trim();
      const roleId = selectedRole && selectedRole.id !== -1 ? selectedRole.id : undefined;

      await inviteMember(emails, roleId);

      const emailCount = emails.split(',').map(e => e.trim()).filter(e => e).length;
      const roleText = roleId ? ` with ${selectedRole?.name} role` : '';
      toast.success(`${emailCount} invitation(s) sent${roleText}`);

      setOpen(false);
      form.reset();
      setSelectedRole({ id: -1, name: 'New Member' });
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t("members.failedToSendInvitation"))
    }
  }

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      form.reset();
      setSelectedRole({ id: -1, name: 'New Member' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          {t("members.inviteMember")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("members.inviteTeamMember")}</DialogTitle>
          <DialogDescription>
            {t("members.invitationDescription")}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Addresses</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="email@example.com, another@example.com"
                      aria-invalid={!!form.formState.errors.email}
                      className="min-h-[80px] resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                  <p className="text-xs text-muted-foreground mt-1">
                    Separate multiple emails with commas
                  </p>
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel>Role</FormLabel>
              <Popover open={rolePopoverOpen} onOpenChange={setRolePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={rolePopoverOpen}
                    className="w-full justify-between"
                    disabled={loadingRoles}
                  >
                    {loadingRoles ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      </>
                    ) : (
                      <>
                        {selectedRole?.name || 'New Member'}
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0" align="start">
                  <Command>
                    <CommandList>
                      <CommandEmpty>No roles found</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          onSelect={() => {
                            setSelectedRole({ id: -1, name: 'New Member' });
                            setRolePopoverOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              selectedRole?.id === -1 ? "opacity-100" : "opacity-0"
                            )}
                          />
                          New Member
                        </CommandItem>
                        {roles.map((role) => (
                          <CommandItem
                            key={role.id}
                            value={role.name}
                            onSelect={() => {
                              setSelectedRole(role);
                              setRolePopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedRole?.id === role.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {role.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <p className="text-xs text-muted-foreground">
                Default: New Member
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={isSubmitting || !form.formState.isValid}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("members.sending")}
                  </>
                ) : (
                  t("members.sendInvitation")
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
