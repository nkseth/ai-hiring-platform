import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, UserX, Clock } from 'lucide-react';

interface JobSummaryCardsProps {
  jobId: number;
}

export async function JobSummaryCards({ jobId }: JobSummaryCardsProps) {
  return (
    <div className='*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-3 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4'>
      <Card className='@container/card py-2'>
        <CardHeader className='flex flex-row items-center justify-between space-y-0 py-2'>
          <CardTitle className='text-xs font-medium'>
            Total Candidates
          </CardTitle>
          <Users className='text-muted-foreground h-3.5 w-3.5' />
        </CardHeader>
        <CardContent className='pt-1 pb-2'>
          <div className='text-xl font-bold'>3</div>
          <p className='text-muted-foreground text-xs'>
            All applications received
          </p>
        </CardContent>
      </Card>

      <Card className='@container/card py-2'>
        <CardHeader className='flex flex-row items-center justify-between space-y-0 py-2'>
          <CardTitle className='text-xs font-medium'>Hired</CardTitle>
          <UserCheck className='h-3.5 w-3.5 text-green-600' />
        </CardHeader>
        <CardContent className='pt-1 pb-2'>
          <div className='text-xl font-bold text-green-600'>1</div>
          <p className='text-muted-foreground text-xs'>Successfully hired</p>
        </CardContent>
      </Card>

      <Card className='@container/card py-2'>
        <CardHeader className='flex flex-row items-center justify-between space-y-0 py-2'>
          <CardTitle className='text-xs font-medium'>Rejected</CardTitle>
          <UserX className='h-3.5 w-3.5 text-red-600' />
        </CardHeader>
        <CardContent className='pt-1 pb-2'>
          <div className='text-xl font-bold text-red-600'>0</div>
          <p className='text-muted-foreground text-xs'>Applications rejected</p>
        </CardContent>
      </Card>

      <Card className='@container/card py-2'>
        <CardHeader className='flex flex-row items-center justify-between space-y-0 py-2'>
          <CardTitle className='text-xs font-medium'>Pending</CardTitle>
          <Clock className='h-3.5 w-3.5 text-yellow-600' />
        </CardHeader>
        <CardContent className='pt-1 pb-2'>
          <div className='text-xl font-bold text-yellow-600'>2</div>
          <p className='text-muted-foreground text-xs'>Awaiting review</p>
        </CardContent>
      </Card>
    </div>
  );
}
