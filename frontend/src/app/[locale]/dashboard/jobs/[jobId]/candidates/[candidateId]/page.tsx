import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getCandidate, processingStatus } from '@/lib/actions/candidate';
import {
  Mail,
  Phone,
  Briefcase,
  Building,
  GraduationCap,
  DollarSign,
  FileText,
  MessageSquare,
  Handshake,
  Trophy,
  Target,
  Clock,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import PageContainer from '@/components/layout/page-container';
import CircularProgress from '@/components/ui/circular-progress';

interface CandidateData {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  skills: string;
  education: string;
  currentCompany: string;
  currentPosition: string;
  expectedSalary: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  stageStatus: string;
}

interface ProcessingData {
  processStatus: string;
  processStatusPercentage: number;
  processAttempts: number;
  jobFitScore: number | null;
  jobFitReason: string | null;
  queueId: string | null;
  riskStatus: string | null;
  stageStatus: string;
}

interface CandidateViewPageProps {
  params: Promise<{
    candidateId: string;
    jobId: string;
  }>;
}

export default async function CandidateViewPage({
  params
}: CandidateViewPageProps) {
  const { candidateId } = await params
  const { jobId } = await params

  // Fetch data on the server
  const candidate = await processingStatus(Number(candidateId));
  const processingData = await getCandidate(Number(candidateId));

  const fullName = `${candidate.firstName} ${candidate.lastName}`.trim();

  return (
    <PageContainer scrollable={true}>
      <Tabs defaultValue='screening' className='w-full'>
        <TabsList className='grid w-full grid-cols-3'>
          <TabsTrigger value='screening' className='flex items-center gap-2'>
            <FileText className='h-4 w-4' />
            Screening Report
          </TabsTrigger>
          <TabsTrigger value='interview' className='flex items-center gap-2'>
            <MessageSquare className='h-4 w-4' />
            Interview Report
          </TabsTrigger>
          <TabsTrigger value='offer' className='flex items-center gap-2'>
            <Handshake className='h-4 w-4' />
            Offer Report
          </TabsTrigger>
        </TabsList>

        <TabsContent value='screening' className='mt-6'>
          <div className='space-y-6'>
            {/* Job Fit Score Card */}
            <Card className=''>
              <CardHeader>
                <div className='flex items-center gap-3'>
                  <div className='flex-1'>
                    <CardTitle className='text-xl'>{fullName}</CardTitle>
                    <CardDescription>
                      {candidate.currentPosition}{' '}
                      {candidate.currentCompany &&
                        `at ${candidate.currentCompany}`}
                    </CardDescription>
                  </div>
                  <Badge variant='secondary'>
                    Applied{' '}
                    {formatDistanceToNow(new Date(candidate.createdAt), {
                      addSuffix: true
                    })}
                  </Badge>
                </div>
                Job Fit Score: {processingData.jobFitScore}
              </CardHeader>
              <CardContent className='space-y-6'>
                {/* Contact Information */}
                <div className='space-y-3'>
                  <h4 className='text-muted-foreground text-sm font-medium tracking-wide uppercase'>
                    Contact Information
                  </h4>
                  <div className='space-y-3'>
                    <div className='flex items-center gap-3'>
                      <Mail className='text-muted-foreground h-4 w-4' />
                      <span className='text-sm'>{candidate.email}</span>
                    </div>
                    {candidate.phone && (
                      <div className='flex items-center gap-3'>
                        <Phone className='text-muted-foreground h-4 w-4' />
                        <span className='text-sm'>{candidate.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Screening Details Card */}
            <Card>
              <CardHeader>
                <CardTitle>Screening Details</CardTitle>
                <CardDescription>
                  Detailed screening information and assessment
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                  <div className='space-y-4'>
                    <h4 className='font-medium'>Application Details</h4>
                    <div className='space-y-2 text-sm'>
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>Applied:</span>
                        <span>
                          {formatDistanceToNow(new Date(candidate.createdAt), {
                            addSuffix: true
                          })}
                        </span>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>
                          Last Updated:
                        </span>
                        <span>
                          {formatDistanceToNow(new Date(candidate.updatedAt), {
                            addSuffix: true
                          })}
                        </span>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>Status:</span>
                        <Badge variant='secondary'>
                          {candidate.stageStatus}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className='space-y-4'>
                    <h4 className='font-medium'>Qualifications</h4>
                    <div className='space-y-2 text-sm'>
                      {candidate.education && (
                        <div className='flex justify-between'>
                          <span className='text-muted-foreground'>
                            Education:
                          </span>
                          <span className='pl-2'>{candidate.education}</span>
                        </div>
                      )}
                      {candidate.expectedSalary && (
                        <div className='flex justify-between'>
                          <span className='text-muted-foreground'>
                            Expected Salary:
                          </span>
                          <span>
                            ${candidate.expectedSalary.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {candidate.skills && (
                  <>
                    <Separator className='my-6' />
                    <div className='space-y-2'>
                      <h4 className='font-medium'>Skills & Expertise</h4>
                      <div className='bg-muted/50 rounded-lg p-4'>
                        <p className='text-sm leading-relaxed'>
                          {candidate.skills}
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {candidate.notes && (
                  <>
                    <Separator className='my-6' />
                    <div className='space-y-2'>
                      <h4 className='font-medium'>Additional Notes</h4>
                      <div className='bg-muted/50 rounded-lg p-4'>
                        <p className='text-sm leading-relaxed'>
                          {candidate.notes}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value='interview' className='mt-6'>
          <Card>
            <CardHeader>
              <CardTitle>Interview Report</CardTitle>
              <CardDescription>
                Interview feedback and assessment for {fullName}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className='text-muted-foreground py-12 text-center'>
                <MessageSquare className='mx-auto mb-4 h-12 w-12 opacity-50' />
                <p>No interview reports available yet.</p>
                <p className='text-sm'>
                  Interview reports will appear here once interviews are
                  conducted.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value='offer' className='mt-6'>
          <Card>
            <CardHeader>
              <CardTitle>Offer Report</CardTitle>
              <CardDescription>
                Offer details and negotiation history for {fullName}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className='text-muted-foreground py-12 text-center'>
                <Handshake className='mx-auto mb-4 h-12 w-12 opacity-50' />
                <p>No offer reports available yet.</p>
                <p className='text-sm'>
                  Offer details will appear here once an offer is extended.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
