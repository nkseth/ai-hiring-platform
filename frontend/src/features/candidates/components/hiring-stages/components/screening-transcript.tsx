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
    FileText,
    Mic,
    MicOff,
    Clock,
    AlertTriangle,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { getCandidateScreeningTranscript, getCandidateScreeningRecording } from '@/lib/actions/candidate';
import { useTranslation } from '@/components/providers/i18n-provider';

interface ScreeningTranscriptProps {
    attemptId: number | string;
}

interface RecordingData {
    available: boolean;
    reason?: string;
    message?: string;
    audioUrl?: string;
    expiresAt?: string;
    deletedAt?: string;
    conversationId?: string;
    callDuration?: number;
    startedAt?: string;
    hasUserAudio?: boolean;
    hasResponseAudio?: boolean;
}

export function ScreeningTranscript({ attemptId }: ScreeningTranscriptProps) {
    const { data: session } = useSession();
    const [info, setInfo] = useState<any | null>(null);
    const [transcript, setTranscript] = useState<string | any[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [recording, setRecording] = useState<RecordingData | null>(null);
    const [isRecordingLoading, setIsRecordingLoading] = useState(true);
    const [isAudioLoading, setIsAudioLoading] = useState(false);
    const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
    const audioBlobUrlRef = useRef<string | null>(null);
    const { t } = useTranslation();

    useEffect(() => {
        const fetchTranscript = async () => {
            if (!attemptId) return;

            try {
                setIsLoading(true);
                const response = await getCandidateScreeningTranscript(attemptId.toString());

                if (response.success && response.data) {
                    setInfo(response.data);
                    setTranscript(response.data.transcript);
                } else {
                    console.error('Failed to fetch transcript:', response.error);
                }
            } catch (error) {
                console.error('Error fetching transcript:', error);
            } finally {
                setIsLoading(false);
            }
        };

        const fetchRecording = async () => {
            if (!attemptId) return;

            try {
                setIsRecordingLoading(true);
                const response = await getCandidateScreeningRecording(attemptId.toString());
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

    // Cleanup blob URL on unmount
    useEffect(() => {
        return () => {
            if (audioBlobUrlRef.current) {
                URL.revokeObjectURL(audioBlobUrlRef.current);
            }
        };
    }, []);

    const loadAudioBlob = useCallback(async () => {
        if (!recording?.available || !recording.audioUrl || !session?.accessToken || audioBlobUrl) return;

        setIsAudioLoading(true);
        try {
            const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
            const response = await fetch(`${apiBaseUrl}${recording.audioUrl}`, {
                headers: {
                    'Authorization': `Bearer ${session.accessToken}`,
                },
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch audio: ${response.status}`);
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            audioBlobUrlRef.current = url;
            setAudioBlobUrl(url);
        } catch (error) {
            console.error('Error loading audio:', error);
            toast.error('Failed to load audio recording');
        } finally {
            setIsAudioLoading(false);
        }
    }, [recording, session?.accessToken, audioBlobUrl]);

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
        toast.success(t('transcripts.screening.copied'), {
            description: t('transcripts.screening.copiedDescription'),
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
        a.download = `${t('transcripts.screening.downloadFilename')}-${(info?.candidateName || 'candidate').replace(/\s+/g, '-').toLowerCase()}.txt`;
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

    const recordingExpiryInfo = useMemo(() => {
        if (!recording?.available || !recording.expiresAt) return null;

        const expiresAt = new Date(recording.expiresAt);
        const now = new Date();
        const hoursRemaining = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);

        if (hoursRemaining <= 0) {
            return { expired: true, text: 'Recording has expired', variant: 'destructive' as const };
        }

        const timeText = formatDistanceToNow(expiresAt, { addSuffix: true });

        if (hoursRemaining <= 48) {
            return { expired: false, text: `Recording expires ${timeText}`, variant: 'warning' as const, urgent: true };
        }

        return { expired: false, text: `Recording available until ${format(expiresAt, 'PPP p')}`, variant: 'info' as const, urgent: false };
    }, [recording]);

    const renderRecordingContent = () => {
        if (isRecordingLoading) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                    <p>{t('transcripts.screening.recording.loading')}</p>
                </div>
            );
        }

        if (!recording || !recording.available) {
            const reason = recording?.reason;
            let icon = <MicOff className="h-10 w-10 mb-2 opacity-20" />;
            let message = recording?.message || t('transcripts.screening.recording.noRecording');

            if (reason === 'deleted') {
                icon = <MicOff className="h-10 w-10 mb-2 text-destructive/40" />;
                message = recording?.message || t('transcripts.screening.recording.deletedMessage');
                if (recording?.deletedAt) {
                    message += ` (${t('transcripts.screening.recording.deleted')} ${format(new Date(recording.deletedAt), 'PPP')})`;
                }
            } else if (reason === 'no_audio') {
                message = recording?.message || t('transcripts.screening.recording.noAudioMessage');
            }

            return (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    {icon}
                    <p className="text-center max-w-md">{message}</p>
                </div>
            );
        }

        return (
            <div className="space-y-4 p-4">
                {recordingExpiryInfo && !recordingExpiryInfo.expired && (
                    <Alert variant={recordingExpiryInfo.urgent ? 'destructive' : 'default'}
                        className={recordingExpiryInfo.urgent
                            ? 'border-amber-500/50 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-200 [&>svg]:text-amber-600'
                            : 'border-blue-500/50 bg-blue-50 dark:bg-blue-950/20 text-blue-800 dark:text-blue-200 [&>svg]:text-blue-600'
                        }
                    >
                        {recordingExpiryInfo.urgent ? <AlertTriangle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                        <AlertTitle>{recordingExpiryInfo.urgent ? t('transcripts.screening.recording.expiringSoon') : t('transcripts.screening.recording.availability')}</AlertTitle>
                        <AlertDescription>{recordingExpiryInfo.text}</AlertDescription>
                    </Alert>
                )}

                {recordingExpiryInfo?.expired && (
                    <Alert variant="destructive">
                        <MicOff className="h-4 w-4" />
                        <AlertTitle>{t('transcripts.screening.recording.expired')}</AlertTitle>
                        <AlertDescription>{t('transcripts.screening.recording.expiredMessage')}</AlertDescription>
                    </Alert>
                )}

                {!recordingExpiryInfo?.expired && (
                    <div className="space-y-3">
                        {isAudioLoading ? (
                            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                                <Loader2 className="h-6 w-6 animate-spin mb-3 text-primary" />
                                <p className="text-sm">Loading audio...</p>
                            </div>
                        ) : audioBlobUrl ? (
                            <div className="space-y-3">
                                <div className="bg-muted/30 rounded-lg p-4 border">
                                    <audio controls className="w-full" src={audioBlobUrl} preload="auto">
                                        Your browser does not support the audio element.
                                    </audio>
                                </div>
                                {recording.callDuration && (
                                 <p className="text-xs text-muted-foreground text-center">
                                         {t('transcripts.screening.recording.callDuration').replace('{{duration}}', formatDuration(recording.callDuration))}
                                     </p>
                                )}
                                <div className="flex justify-center">
                                <Button
                                         variant="outline"
                                         size="sm"
                                         onClick={() => {
                                             if (!audioBlobUrl) return;
                                             const a = document.createElement('a');
                                             a.href = audioBlobUrl;
                                             a.download = `${t('transcripts.screening.recording.downloadAudio')}-${(info?.candidateName || 'candidate').replace(/\s+/g, '-').toLowerCase()}.mp3`;
                                             document.body.appendChild(a);
                                             a.click();
                                             document.body.removeChild(a);
                                         }}
                                     >
                                         <Download className="h-4 w-4 mr-2" />
                                         {t('transcripts.screening.recording.downloadAudio')}
                                     </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                                 <Button variant="outline" size="sm" onClick={loadAudioBlob}>
                                     <Mic className="h-4 w-4 mr-2" />
                                     {t('transcripts.screening.recording.loadAudio')}
                                 </Button>
                                 <p className="text-xs text-muted-foreground mt-2">{t('transcripts.screening.recording.loadAudioMessage')}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderTranscriptContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                    <p>{t('transcripts.screening.loading')}</p>
                </div>
            );
        }

        if (!transcript) {
            return (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <MessageSquare className="h-10 w-10 mb-2 opacity-20" />
                    <p>{t('transcripts.screening.noTranscript')}</p>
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
                                    <AvatarFallback className={cn("text-xs", isCandidate ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                                        {msg.speaker?.charAt(0).toUpperCase() || '?'}
                                    </AvatarFallback>
                                </Avatar>
                                <div className={cn(
                                    "flex flex-col max-w-[80%] rounded-lg p-3 text-sm",
                                    isCandidate
                                        ? "bg-primary/5 border border-primary/10 rounded-tr-none"
                                        : "bg-muted/50 border border-border rounded-tl-none"
                                )}>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-semibold text-xs">{msg.speaker}</span>
                                        {msg.timestamp && <span className="text-[10px] text-muted-foreground">{msg.timestamp}</span>}
                                    </div>
                                    <p className="whitespace-pre-wrap leading-relaxed">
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

    return (
        <div className="space-y-6 h-full flex flex-col">
            <div className="flex-1 flex flex-col min-h-0 pt-2">
                <Tabs defaultValue="recording" className="flex-1 flex flex-col">
                    <div className="flex flex-row items-center justify-between pb-4">
                        <TabsList className="bg-muted/50 h-9">
                             <TabsTrigger value="recording" className="h-7 text-sm gap-1.5">
                                 <Mic className="h-3.5 w-3.5" />
                                 {t('transcripts.screening.tabs.recording')}
                                 {recording && !recording.available && recording.reason === 'deleted' && (
                                     <Badge variant="outline" className="text-[9px] px-1 h-3.5 ml-1 text-destructive border-destructive/30">{t('transcripts.screening.recording.deletedBadge')}</Badge>
                                 )}
                                 {recordingExpiryInfo?.expired && (
                                     <Badge variant="outline" className="text-[9px] px-1 h-3.5 ml-1 text-destructive border-destructive/30">{t('transcripts.screening.recording.expiredBadge')}</Badge>
                                 )}
                             </TabsTrigger>
                             <TabsTrigger value="transcript" className="h-7 text-sm gap-1.5">
                                 <FileText className="h-3.5 w-3.5" />
                                 {t('transcripts.screening.tabs.transcript')}
                             </TabsTrigger>
                        </TabsList>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={handleCopyTranscript}
                                 title={t('transcripts.screening.actions.copy')}
                                 disabled={!transcript || isLoading}
                             >
                                 <Copy className="h-4 w-4" />
                             </Button>
                             <Button
                                 variant="outline"
                                 size="sm"
                                 className="h-8 w-8 p-0"
                                 onClick={handleDownloadTranscript}
                                 title={t('transcripts.screening.actions.download')}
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
