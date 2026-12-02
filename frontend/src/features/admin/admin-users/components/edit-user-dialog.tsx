'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Pencil, Loader2, Key } from 'lucide-react';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import { cn } from '@/lib/utils';
import { updateAdminUser,} from '@/lib/actions/admin/admin-user';

const editUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Please enter a valid phone number'),
});

type EditUserFormData = z.infer<typeof editUserSchema>;

interface EditUserDialogProps {
  user: {
    id: number;
    email: string;
    phone: string;
    firstName?: string;
    lastName?: string;
  };
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

export function EditUserDialog({ user, onSuccess, trigger }: EditUserDialogProps) {
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      email: user.email,
      phone: user.phone,
    }
  });

  // Update form values when user prop changes
  useEffect(() => {
    reset({
      email: user.email,
      phone: user.phone,
    });
  }, [user, reset]);

  const onSubmit = async (data: EditUserFormData) => {
    const result = await updateAdminUser(user.id, data);
    
    if (result.success) {
      toast.success('User updated successfully');
      setOpen(false);
      onSuccess?.();
    } else {
      toast.error(result.error || 'Failed to update user');
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      reset({
        email: user.email,
        phone: user.phone,
      });
    }
  };



  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm">
            <Pencil className="h-4 w-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>
            Update user information for{' '}
            {user.firstName && user.lastName 
              ? `${user.firstName} ${user.lastName}` 
              : user.email
            }
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              placeholder="name@example.com"
              type="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect="off"
              {...register('email')}
              className={cn(errors.email && 'border-destructive')}
            />
            {errors.email && (
              <p className="text-destructive text-sm">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="phone">Phone</Label>
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  id="phone"
                  defaultCountry="US"
                  international
                  focusInputOnCountrySelection
                  countryCallingCodeEditable={false}
                  value={field.value}
                  onChange={(value) => field.onChange(value || '')}
                  className={cn(errors.phone && 'border-destructive')}
                />
              )}
            />
            {errors.phone && (
              <p className="text-destructive text-sm">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <div className="flex flex-col space-y-1">
              <Label className="text-sm font-medium">Password</Label>
              <p className="text-sm text-muted-foreground">
                Generate a new password for this user
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update User'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
