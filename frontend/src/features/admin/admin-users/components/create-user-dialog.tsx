'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Loader2, UserPlus, RefreshCw } from 'lucide-react';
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
import { SingleSelect } from '@/components/ui/single-select';
import { Switch } from '@/components/ui/switch';
import { PasswordStrengthIndicator, isPasswordStrong } from '@/components/ui/password-strength';
import { cn } from '@/lib/utils';
import { JOB_TITLE_OPTIONS } from '@/constants/job-titles';
import { createAdminUser } from '@/lib/actions/admin/admin-user';

const createUserSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Please enter a valid phone number'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .refine((password) => isPasswordStrong(password), {
      message: 'Password must meet all strength requirements'
    }),
  title: z.string().min(1, 'Please select a job title'),
  sendMail: z.boolean().default(true)
});

type CreateUserFormData = z.infer<typeof createUserSchema>;

// Function to generate a secure password
const generateSecurePassword = (): string => {
  const length = 12;
  const charset = {
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
  };
  
  let password = '';
  
  // Ensure at least one character from each category
  password += charset.lowercase[Math.floor(Math.random() * charset.lowercase.length)];
  password += charset.uppercase[Math.floor(Math.random() * charset.uppercase.length)];
  password += charset.numbers[Math.floor(Math.random() * charset.numbers.length)];
  password += charset.symbols[Math.floor(Math.random() * charset.symbols.length)];
  
  // Fill the rest randomly
  const allChars = charset.lowercase + charset.uppercase + charset.numbers + charset.symbols;
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  // Shuffle the password to randomize the position of guaranteed characters
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

interface CreateUserDialogProps {
  onSuccess?: () => void;
}

export function CreateUserDialog({ onSuccess }: CreateUserDialogProps = {}) {
  const [open, setOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      title: '',
      sendMail: true
    }
  });

  const passwordValue = watch('password');

  const handleGeneratePassword = () => {
    const newPassword = generateSecurePassword();
    setValue('password', newPassword);
    setShowPassword(true); // Show the generated password
  };

  const onSubmit = async (data: CreateUserFormData) => {
    const result = await createAdminUser(data);
    
    if (result.success) {
      toast.success('Admin user created successfully');
      setOpen(false);
      reset();
      onSuccess?.();
    } else {
      // Show error toast with the specific error message from the API
      toast.error(result.error || 'Failed to create admin user');
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      reset();
      setShowPassword(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <DialogDescription>
            Create a new user account. You can generate a secure password or enter one manually. 
            Optionally send the credentials via email to the user.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                placeholder="John"
                autoCapitalize="words"
                autoComplete="given-name"
                autoCorrect="off"
                {...register('firstName')}
                className={cn(errors.firstName && 'border-destructive')}
              />
              {errors.firstName && (
                <p className="text-destructive text-sm">
                  {errors.firstName.message}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                placeholder="Doe"
                autoCapitalize="words"
                autoComplete="family-name"
                autoCorrect="off"
                {...register('lastName')}
                className={cn(errors.lastName && 'border-destructive')}
              />
              {errors.lastName && (
                <p className="text-destructive text-sm">
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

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

          <div className="grid gap-2">
            <Label htmlFor="title">Job Title</Label>
            <Controller
              name="title"
              control={control}
              render={({ field }) => (
                <SingleSelect
                  options={JOB_TITLE_OPTIONS}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select a job title"
                  searchPlaceholder="Search job titles..."
                  emptyText="No job titles found."
                  className={cn(errors.title && 'border-destructive')}
                />
              )}
            />
            {errors.title && (
              <p className="text-destructive text-sm">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGeneratePassword}
                className="h-8 px-3 text-xs"
              >
                <RefreshCw className="mr-1 h-3 w-3" />
                Generate
              </Button>
            </div>
            <div className="relative">
              <Input
                id="password"
                placeholder="Enter a strong password or generate one"
                type={showPassword ? 'text' : 'password'}
                autoCapitalize="none"
                autoComplete="new-password"
                {...register('password')}
                className={cn(errors.password && 'border-destructive')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-muted-foreground absolute top-1/2 right-3 -translate-y-1/2"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                <span className="sr-only">
                  {showPassword ? 'Hide password' : 'Show password'}
                </span>
              </button>
            </div>
            <PasswordStrengthIndicator password={passwordValue || ''} />
            {errors.password && (
              <p className="text-destructive text-sm">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="grid gap-3">
            <div className="flex items-center justify-between space-x-2">
              <div className="space-y-1">
                <Label htmlFor="sendMail" className="text-sm font-medium">
                  Send credentials via email
                </Label>
                <p className="text-xs text-muted-foreground">
                  The user will receive an email with their login credentials
                </p>
              </div>
              <Controller
                name="sendMail"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="sendMail"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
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
                  Creating...
                </>
              ) : (
                'Create User'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
