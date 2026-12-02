import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { HTMLEditor } from './html-editor';

interface FormFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: 'input' | 'textarea' | 'html-editor' | 'select';
  placeholder?: string;
  options?: Array<{ id: number | string; name: string }>;
  required?: boolean;
  className?: string;
  minHeight?: string;
  rows?: number;
}

export function FormField({
  label,
  name,
  value,
  onChange,
  error,
  type = 'input',
  placeholder,
  options = [],
  required = false,
  className,
  minHeight,
  rows = 3
}: FormFieldProps) {
  const renderInput = () => {
    switch (type) {
      case 'html-editor':
        return (
          <HTMLEditor
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            minHeight={minHeight}
          />
        );
      case 'textarea':
        return (
          <Textarea
            id={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={rows}
            className={cn(
              'resize-none text-sm',
              error && 'border-destructive focus-visible:ring-destructive',
              className
            )}
          />
        );
      case 'select':
        return (
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger
              className={cn(
                'h-9 text-sm',
                error && 'border-destructive focus:ring-destructive',
                className
              )}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id.toString()}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      default:
        return (
          <Input
            id={name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={cn(
              'h-9 text-sm',
              error && 'border-destructive focus-visible:ring-destructive',
              className
            )}
          />
        );
    }
  };

  return (
    <div className='space-y-1.5'>
      <Label htmlFor={name} className='text-sm font-medium'>
        {label}
        {required && <span className='text-destructive ml-1'>*</span>}
      </Label>
      {renderInput()}
      {error && <p className='text-destructive text-xs'>{error}</p>}
    </div>
  );
}
