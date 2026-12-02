import { Card, CardContent } from '@/components/ui/card';
import { 
  CheckCircle, 
  Clock, 
  FileText, 
  Eye, 
  XCircle 
} from 'lucide-react';
import { ProgressCardsProps } from './types';

const Progress = ({ 
  title, 
  description, 
  icon: Icon, 
  variant = 'default' 
}: {
  title: string;
  description: string;
  icon: any;
  variant?: 'default' | 'pending' | 'approved' | 'rejected' | 'review';
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'approved':
        return 'border-emerald-200 bg-emerald-50';
      case 'rejected':
        return 'border-red-200 bg-red-50';
      case 'review':
        return 'border-blue-200 bg-blue-50';
      case 'pending':
        return 'border-amber-200 bg-amber-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  const getIconStyles = () => {
    switch (variant) {
      case 'approved':
        return 'text-emerald-600';
      case 'rejected':
        return 'text-red-600';
      case 'review':
        return 'text-blue-600';
      case 'pending':
        return 'text-amber-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <Card className={`transition-colors ${getVariantStyles()}`}>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm ${getIconStyles()}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-600">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ProgressCards = ({ status }: ProgressCardsProps) => {
  const getProgressData = () => {
    const baseProgress = [
      {
        title: 'Documents Submitted',
        description: 'Business documents uploaded and submitted',
        icon: FileText,
        variant: 'approved' as const
      }
    ];

    switch (status.status) {
      case 'PENDING':
        return [
          ...baseProgress,
          {
            title: 'Awaiting Review',
            description: 'Your documents are queued for verification',
            icon: Clock,
            variant: 'pending' as const
          }
        ];
      case 'IN_REVIEW':
        return [
          ...baseProgress,
          {
            title: 'Under Review',
            description: 'Our team is reviewing your documents',
            icon: Eye,
            variant: 'review' as const
          }
        ];
      case 'APPROVED':
        return [
          ...baseProgress,
          {
            title: 'Review Complete',
            description: 'Documents have been reviewed',
            icon: Eye,
            variant: 'approved' as const
          },
          {
            title: 'Organization Verified',
            description: 'Your organization is now verified',
            icon: CheckCircle,
            variant: 'approved' as const
          }
        ];
      case 'REJECTED':
        return [
          ...baseProgress,
          {
            title: 'Review Complete',
            description: 'Documents have been reviewed',
            icon: Eye,
            variant: 'approved' as const
          },
          {
            title: 'Verification Rejected',
            description: 'Please review feedback and resubmit',
            icon: XCircle,
            variant: 'rejected' as const
          }
        ];
      default:
        return baseProgress;
    }
  };

  const progressData = getProgressData();

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {progressData.map((item, index) => (
        <Progress
          key={index}
          title={item.title}
          description={item.description}
          icon={item.icon}
          variant={item.variant}
        />
      ))}
    </div>
  );
};
