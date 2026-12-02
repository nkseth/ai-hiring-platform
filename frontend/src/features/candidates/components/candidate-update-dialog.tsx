// "use client"

// import { Button } from '@/components/ui/button';
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogFooter,
//   DialogHeader,
//   DialogTitle
// } from '@/components/ui/dialog';
// import { Input } from '@/components/ui/input';
// import { useState } from 'react';
// import { toast } from 'sonner';
// import { useRouter } from 'next/navigation';
// import { Loader2 } from 'lucide-react';
// import { z } from 'zod';
// import { useForm } from 'react-hook-form';
// import { zodResolver } from '@hookform/resolvers/zod';
// import {
//   Form,
//   FormControl,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormMessage
// } from '@/components/ui/form';
// import { updateCandidate } from '@/lib/actions/candidate';
// import { PhoneInput } from '@/components/ui/phone-input';
// import { cn } from '@/lib/utils';

// // Define the form schema with Zod
// const formSchema = z.object({
//   email: z.string().email('Invalid email address'),
//   phone: z.string().min(10, 'Phone number is too short').max(15, 'Phone number is too long')
// });

// type FormValues = z.infer<typeof formSchema>;

// interface CandidateUpdateDialogProps {
//   candidate: any;
//   open: boolean;
//   onOpenChange: (open: boolean) => void;
// }

// export function CandidateUpdateDialog({
//   candidate,
//   open,
//   onOpenChange
// }: CandidateUpdateDialogProps) {
//   const [isLoading, setIsLoading] = useState(false);
//   const router = useRouter();

//   // Initialize the form with react-hook-form and zod validation
//   const form = useForm<FormValues>({
//     resolver: zodResolver(formSchema),
//     defaultValues: {
//       email: candidate.email || '',
//       phone: candidate.phone || '',
//     }
//   });

//   const { formState: { errors } } = form;

//   const onSubmit = async (data: FormValues) => {
//     setIsLoading(true);

//     try {
//         await updateCandidate(candidate.id, data);
//       toast.success('Candidate updated successfully');
//       onOpenChange(false);
//       router.refresh();
//     } catch (error) {
//       toast.error('Failed to update candidate');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   return (
//     <Dialog open={open} onOpenChange={onOpenChange}>
//       <DialogContent>
//         <DialogHeader>
//           <DialogTitle>Update Candidate</DialogTitle>
//           <DialogDescription>
//             Update the details of the candidate.
//           </DialogDescription>
//         </DialogHeader>
//         <Form {...form}>
//           <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
//             <FormField
//               control={form.control}
//               name="email"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Email</FormLabel>
//                   <FormControl>
//                     <Input placeholder="Email" {...field} />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />
            
//             <FormField
//               control={form.control}
//               name="phone"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Phone</FormLabel>
//                   <FormControl>
//                     <PhoneInput
//                       defaultCountry='US'
//                       international
//                       focusInputOnCountrySelection
//                       countryCallingCodeEditable={false}
//                       value={field.value}
//                       onChange={(value) => field.onChange(value || '')}
//                       className={cn(errors.phone && 'border-destructive')}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />
//             <DialogFooter>
//               <Button
//                 type="submit"
//                 disabled={isLoading}
//                 className="w-full"
//               >
//                 {isLoading ? (
//                   <>
//                     <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                     Saving...
//                   </>
//                 ) : (
//                   'Save Changes'
//                 )}
//               </Button>
//             </DialogFooter>
//           </form>
//         </Form>
//       </DialogContent>
//     </Dialog>
//   );
// }
          