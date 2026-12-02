'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader, Plus } from 'lucide-react';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { createFavoriteQuestionList } from '@/lib/actions/question';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

const favoriteListSchema = z.object({
  question_list_name: z
    .string()
    .min(1, 'List name is required')
    .max(100, 'List name must be under 100 characters'),
  question_list_description: z
    .string()
    .max(500, 'Description must be under 500 characters')
    .optional()
    .default('')
});

type FavoriteListFormValues = z.infer<typeof favoriteListSchema>;

interface CreateFavoriteListDialogProps {
  trigger?: React.ReactNode;
}

export function CreateFavoriteListDialog({
  trigger
}: CreateFavoriteListDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const form = useForm<FavoriteListFormValues>({
    resolver: zodResolver(favoriteListSchema),
    defaultValues: {
      question_list_name: '',
      question_list_description: ''
    }
  });

  const onSubmit = (values: FavoriteListFormValues) => {
    startTransition(async () => {
      const result = await createFavoriteQuestionList({
        question_list_name: values.question_list_name,
        question_list_description: values.question_list_description || '',
        question_list: []
      });

      if (result.success) {
        toast.success('Favorite question list created successfully');
        setOpen(false);
        form.reset();
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to create favorite question list');
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className='mr-2 h-4 w-4' />
            Create List
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className='max-w-md'>
        <DialogHeader className='space-y-2 pb-4'>
          <DialogTitle className='text-xl font-semibold'>
            Create Favorite Question List
          </DialogTitle>
          <DialogDescription className='text-muted-foreground text-sm leading-relaxed'>
            Create a new list to organize your favorite questions.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <FormField
              control={form.control}
              name='question_list_name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='text-sm font-medium'>
                    List Name
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder='e.g. Coding Questions'
                      className='text-sm'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='question_list_description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='text-sm font-medium'>
                    Description
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder='Describe this question list...'
                      className='min-h-[80px] resize-none text-sm'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className='gap-2 border-t pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setOpen(false)}
                className='text-sm'
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={isPending}
                className='min-w-[100px] text-sm'
              >
                {isPending ? (
                  <>
                    <Loader className='mr-2 h-4 w-4 animate-spin' />
                    Creating...
                  </>
                ) : (
                  'Create List'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
