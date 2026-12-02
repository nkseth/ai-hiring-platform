'use client';

import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
    Download,
    Copy,
    MessageSquare,
    Timer,
    Loader2,
    Video,
    VideoOff,
    Clock,
    AlertTriangle,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useState, useEffect, useMemo } from 'react';
import { getCandidateInterviewTranscript, getCandidateInterviewRecording } from '@/lib/actions/candidate';
import { useTranslation } from '@/components/providers/i18n-provider';

interface InterviewTranscriptProps {
    attemptId: number | string;
}

interface RecordingData {
    available: boolean;
    reason?: string;
    message?: string;
    videoUrl?: string;
    expiresAt?: string;
    expiredAt?: string;
    recordingId?: string;
    startedAt?: string;
    completedAt?: string;
}

export function InterviewTranscript({ attemptId }: InterviewTranscriptProps) {
    const [info, setInfo] = useState<any | null>(null);
    const [transcript, setTranscript] = useState<string | any[] | null>(null);
    const [transcriptError, setTranscriptError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [recording, setRecording] = useState<RecordingData | null>(null);
    const [isRecordingLoading, setIsRecordingLoading] = useState(true);
    const { t } = useTranslation();

    useEffect(() => {
        const fetchTranscript = async () => {
            if (!attemptId) return;

            try {
                setIsLoading(true);
                setTranscriptError(null);
                const response = await getCandidateInterviewTranscript(attemptId.toString());
                if (response.success && response.data) {
                    setInfo(response.data);
                    setTranscript(response.data.transcript);
                } else {
                    setTranscriptError(
                        typeof response.error === 'string' ? response.error : 'Failed to load transcript'
                    );
                }
            } catch (error) {
                setTranscriptError(
                    error instanceof Error ? error.message : 'Failed to load transcript'
                );
            } finally {
                setIsLoading(false);
            }
        };

        const fetchRecording = async () => {
            if (!attemptId) return;

            try {
                setIsRecordingLoading(true);
                const response = await getCandidateInterviewRecording(attemptId.toString());
                if (response.success && response.data) {
                    setRecording(response.data);
                } else {
                    setRecording({
                        available: false,
                        reason: 'error',
                        message: typeof response.error === 'string' ? response.error : 'Failed to fetch recording information.',
                    });
                }
            } catch (error) {
                console.error('Error fetching recording:', error);
                setRecording({
                    available: false,
                    reason: 'error',
                    message: 'Failed to fetch recording information.',
                });
            } finally {
                setIsRecordingLoading(false);
            }
        };

        fetchTranscript();
        fetchRecording();
    }, [attemptId]);

    const handleCopyTranscript = () => {
        if (!transcript) return;

        let textToCopy = '';
        if (Array.isArray(transcript)) {
            textToCopy = transcript
                .map((msg: any) => {
                    const content = msg.message ? msg.message : (msg.content ? msg.content : (typeof msg === 'object' ? JSON.stringify(msg) : String(msg)));
                    return `${msg.speaker || 'Unknown'}: ${content}`;
                })
                .join('\n');
        } else {
            textToCopy = typeof transcript === 'object' ? JSON.stringify(transcript, null, 2) : String(transcript);
        }

        navigator.clipboard.writeText(textToCopy);
        toast.success(t('transcripts.interview.copied'), {
            description: t('transcripts.interview.copiedDescription'),
        });
    };

    const handleDownloadTranscript = () => {
        if (!transcript) return;

        let content = '';
        if (Array.isArray(transcript)) {
            content = transcript
                .map((msg: any) => {
                    const text = msg.message ? msg.message : (msg.content ? msg.content : (typeof msg === 'object' ? JSON.stringify(msg) : String(msg)));
                    return `[${msg.timestamp || '00:00'}] ${msg.speaker || 'Unknown'}: ${text}`;
                })
                .join('\n');
        } else {
            content = typeof transcript === 'object' ? JSON.stringify(transcript, null, 2) : String(transcript);
        }

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${t('transcripts.interview.downloadFilename')}-${(info?.candidateName || 'candidate').replace(/\s+/g, '-').toLowerCase()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const formatDuration = (val?: string | number | null) => {
        if (!val) return '—';
        const num = Number(val);
        if (isNaN(num)) return String(val);

        const minutes = Math.floor(num / 60);
        const seconds = Math.floor(num % 60);
        return `${minutes}m ${seconds}s`;
    };

    const formatDate = (dateString?: string | null) => {
        if (!dateString) return '—';
        try {
            return format(new Date(dateString), 'PPP p');
        } catch (e) {
            return dateString;
        }
    };

    const renderTranscriptContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                    <p>{t('transcripts.interview.loading')}</p>
                </div>
            );
        }

        if (transcriptError) {
            return (
                <Alert variant="destructive" className="my-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Failed to load transcript</AlertTitle>
                    <AlertDescription>{transcriptError}</AlertDescription>
                </Alert>
            );
        }

        if (!transcript) {
            return (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <MessageSquare className="h-10 w-10 mb-2 opacity-20" />
                    <p>{t('transcripts.interview.noTranscript')}</p>
                </div>
            );
        }

        if (Array.isArray(transcript)) {
            return (
                <div className="space-y-4">
                    {transcript.map((msg: any, idx: number) => {
                        const isCandidate =
                            msg.speaker?.toLowerCase() === 'candidate' ||
                            msg.speaker?.toLowerCase().includes((info?.candidateName || '').toLowerCase().split(' ')[0]);
                        return (
                            <div key={idx} className={cn("flex gap-3", isCandidate ? "flex-row-reverse" : "flex-row")}>
                                <Avatar className="h-8 w-8 mt-0.5 border">
                                    <AvatarFallback className={cn("text-xs font-semibold", isCandidate ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                                        {msg.speaker?.charAt(0).toUpperCase() || '?'}
                                    </AvatarFallback>
                                </Avatar>
                                <div className={cn(
                                    "flex flex-col max-w-[80%] rounded-lg p-3 text-sm shadow-sm",
                                    isCandidate
                                        ? "bg-primary/5 border border-primary/10 rounded-tr-none"
                                        : "bg-background border border-border rounded-tl-none"
                                )}>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-semibold text-xs text-foreground/80">{msg.speaker}</span>
                                        {msg.timestamp && <span className="text-[10px] text-muted-foreground">{msg.timestamp}</span>}
                                    </div>
                                    <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">
                                        {msg.message ? msg.message : (msg.content ? msg.content : (typeof msg === 'object' ? JSON.stringify(msg) : String(msg)))}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            );
        }

        return (
            <div className="whitespace-pre-wrap text-sm leading-relaxed font-mono bg-muted/30 p-4 rounded-md border border-border/50">
                {typeof transcript === 'object' ? JSON.stringify(transcript, null, 2) : String(transcript)}
            </div>
        );
    };

    const recordingExpiryInfo = useMemo(() => {
        if (!recording?.available || !recording.expiresAt) return null;
        const expiresAt = new Date(recording.expiresAt);
        const now = new Date();
        const hoursRemaining = Math.max(0, (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60));
        const daysRemaining = Math.floor(hoursRemaining / 24);
        const isExpiringSoon = hoursRemaining < 48;
        return {
            expiresAt,
            hoursRemaining,
            daysRemaining,
            isExpiringSoon,
            formattedExpiry: formatDistanceToNow(expiresAt, { addSuffix: true }),
            formattedDate: format(expiresAt, 'PPP p'),
        };
    }, [recording]);

    const renderRecordingContent = () => {
        if (isRecordingLoading) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                    <p>{t('transcripts.interview.recording.loading')}</p>
                </div>
            );
        }

        if (!recording || !recording.available) {
            const reason = recording?.reason;
            const message = recording?.message || t('transcripts.interview.recording.noRecording');

            let icon = <VideoOff className="h-10 w-10 mb-3 opacity-30" />;
            let title = t('transcripts.interview.recording.unavailable');

            if (reason === 'expired') {
                icon = <Clock className="h-10 w-10 mb-3 text-amber-500/60" />;
                title = t('transcripts.interview.recording.expired');
            } else if (reason === 'processing') {
                icon = <Loader2 className="h-10 w-10 mb-3 animate-spin text-blue-500/60" />;
                title = t('transcripts.interview.recording.processing');
            } else if (reason === 'no_bot') {
                icon = <VideoOff className="h-10 w-10 mb-3 opacity-30" />;
                title = t('transcripts.interview.recording.noBot');
            }

            return (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                    {icon}
                    <p className="font-medium text-foreground/80 mb-1">{title}</p>
                    <p className="text-sm text-center max-w-md">{message}</p>
                    {reason === 'expired' && recording?.expiredAt && (
                        <p className="text-xs mt-2 text-muted-foreground">
                            Expired on {format(new Date(recording.expiredAt), 'PPP p')}
                        </p>
                    )}
                </div>
            );
        }

        return (
            <div className="space-y-4 p-4">
                {recordingExpiryInfo && (
                    <Alert className={cn(
                        "border",
                        recordingExpiryInfo.isExpiringSoon
                            ? "border-amber-500/50 bg-amber-50 dark:bg-amber-950/20"
                            : "border-blue-500/30 bg-blue-50 dark:bg-blue-950/20"
                    )}>
                        {recordingExpiryInfo.isExpiringSoon
                            ? <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                            : <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        }
                        <AlertTitle className={cn(
                            "text-sm font-medium",
                            recordingExpiryInfo.isExpiringSoon
                                ? "text-amber-800 dark:text-amber-300"
                                : "text-blue-800 dark:text-blue-300"
                        )}>
                            {recordingExpiryInfo.isExpiringSoon
                                ? 'Recording expiring soon'
                                : 'Recording available for limited time'
                            }
                        </AlertTitle>
                        <AlertDescription className={cn(
                            "text-xs",
                            recordingExpiryInfo.isExpiringSoon
                                ? "text-amber-700 dark:text-amber-400"
                                : "text-blue-700 dark:text-blue-400"
                        )}>
                            {recordingExpiryInfo.isExpiringSoon
                                ? t('transcripts.interview.recording.expiringSoonMessage').replace('{{time}}', recordingExpiryInfo.formattedExpiry)
                                : t('transcripts.interview.recording.availableLimitedMessage').replace('{{date}}', recordingExpiryInfo.formattedDate).replace('{{time}}', recordingExpiryInfo.formattedExpiry)
                            }
                        </AlertDescription>
                    </Alert>
                )}

                {!recording.expiresAt && (
                    <Alert className="border border-muted bg-muted/30">
                        <Video className="h-4 w-4 text-muted-foreground" />
                        <AlertDescription className="text-xs text-muted-foreground">
                            {t('transcripts.interview.recording.storedOnExternal')}
                        </AlertDescription>
                    </Alert>
                )}

                <div className="rounded-lg overflow-hidden border border-border bg-black">
                    <video
                        src={recording.videoUrl}
                        controls
                        className="w-full max-h-[450px]"
                        controlsList="nodownload"
                        preload="metadata"
                    >
                        Your browser does not support video playback.
                    </video>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {recording.startedAt && (
                            <span>{t('transcripts.interview.recording.started').replace('{{date}}', format(new Date(recording.startedAt), 'PPP p'))}</span>
                        )}
                    </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5"
                            onClick={() => {
                                if (recording.videoUrl) {
                                    window.open(recording.videoUrl, '_blank');
                                }
                            }}
                        >
                            <Download className="h-3.5 w-3.5" />
                            {t('transcripts.interview.recording.download')}
                        </Button>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6 h-full flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-6 border-b">
                <div className="flex items-center gap-3">
                    <div className="bg-fuchsia-100 dark:bg-fuchsia-900/20 p-2.5 rounded-full">
                        <Timer className="h-4 w-4 text-fuchsia-600 dark:text-fuchsia-400" />
                    </div>
                    <div>
                        <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">{t('transcripts.interview.sessionLength')}</p>
                        <p className="text-sm font-medium">{formatDuration(info?.duration)}</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0 pt-2">
                <Tabs defaultValue="recording" className="flex-1 flex flex-col">
                    <div className="flex flex-row items-center justify-between pb-4">
                        <TabsList className="bg-muted/50 h-9">
                            <TabsTrigger
                                value="recording"
                                className="h-7 gap-1.5 text-sm"
                            >
                                <Video className="h-3.5 w-3.5" />
                                {t('transcripts.interview.tabs.recording')}
                                {recording && !recording.available && recording.reason === 'expired' && (
                                    <Badge variant="outline" className="text-[9px] px-1 h-3.5 ml-1 text-amber-600 border-amber-300">
                                        {t('transcripts.interview.recording.expiredBadge') || 'Expired'}
                                    </Badge>
                                )}
                            </TabsTrigger>
                            <TabsTrigger
                                value="transcript"
                                className="h-7 gap-1.5 text-sm"
                            >
                                <MessageSquare className="h-3.5 w-3.5" />
                                {t('transcripts.interview.tabs.transcript')}
                            </TabsTrigger>
                        </TabsList>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={handleCopyTranscript}
                                title={t('transcripts.interview.actions.copy')}
                                disabled={!transcript || isLoading}
                            >
                                <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={handleDownloadTranscript}
                                title={t('transcripts.interview.actions.download')}
                                disabled={!transcript || isLoading}
                            >
                                <Download className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    <TabsContent value="recording" className="flex-1 overflow-hidden m-0 border rounded-xl bg-card shadow-sm">
                        <ScrollArea className="h-[500px] w-full">
                            {renderRecordingContent()}
                        </ScrollArea>
                    </TabsContent>
                    <TabsContent value="transcript" className="flex-1 overflow-hidden m-0 border rounded-xl bg-card shadow-sm">
                        <ScrollArea className="h-[500px] w-full p-4">
                            {renderTranscriptContent()}
                        </ScrollArea>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
