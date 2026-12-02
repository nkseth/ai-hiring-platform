import * as Sentry from '@sentry/nextjs';

export type ResumeUploadActionResponse<T = any> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

export type ResumeUploadMetadata = {
  filename: string;
  mimeType: string;
  size: number;
};

export type ResumeUploadPresignData = {
  uploadUrl: string;
  blobName: string;
  expiresAt: string;
  uploadToken: string;
  tokenExpiry: string;
};

export type ResumeUploadConfirmPayload<
  TExtra extends Record<string, unknown> = Record<string, never>
> = {
  blobName: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadToken: string;
  tokenExpiry: string;
} & TExtra;

export type ResumeUploadLifecycleStatus =
  | 'preparing'
  | 'uploading'
  | 'retrying'
  | 'confirming'
  | 'completed'
  | 'error';

export type ResumeUploadProgress = {
  loaded: number;
  total: number;
  percent: number;
  uploadPercent: number;
  phase: ResumeUploadLifecycleStatus;
};

type UploadResumeWithPresignedUrlParams<
  TResponse = any,
  TExtra extends Record<string, unknown> = Record<string, never>
> = {
  file: File;
  createPresign: (
    metadata: ResumeUploadMetadata
  ) => Promise<ResumeUploadActionResponse<ResumeUploadPresignData>>;
  confirmUpload: (
    payload: ResumeUploadConfirmPayload<TExtra>
  ) => Promise<ResumeUploadActionResponse<TResponse>>;
  extraConfirmPayload?: TExtra;
  onStatusChange?: (status: ResumeUploadLifecycleStatus) => void;
  onUploadProgress?: (progress: ResumeUploadProgress) => void;
};

const PROGRESS_RANGES = {
  preparing: { start: 0, end: 8 },
  retrying: { start: 0, end: 8 },
  uploading: { start: 8, end: 92 },
  confirming: { start: 92, end: 99 },
  completed: { start: 100, end: 100 },
  error: { start: 0, end: 0 }
} as const;

const SMOOTH_TICK_MS = 50;

const resolveErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const toUploadRatio = (loaded: number, total: number) => {
  if (total <= 0) return 0;
  return Math.min(1, loaded / total);
};

const mapPhaseProgress = (
  phase: ResumeUploadLifecycleStatus,
  uploadRatio: number
) => {
  const range = PROGRESS_RANGES[phase];
  if (phase === 'completed') return 100;
  if (phase === 'error') return 0;

  const span = range.end - range.start;
  const ratio =
    phase === 'uploading' || phase === 'confirming' ? uploadRatio : 1;

  return Math.round(range.start + span * ratio);
};

const createUploadProgressReporter = (
  fileSize: number,
  onProgress?: (progress: ResumeUploadProgress) => void
) => {
  let phase: ResumeUploadLifecycleStatus = 'preparing';
  let targetPercent = 0;
  let displayedPercent = 0;
  let loadedBytes = 0;
  let uploadRatio = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  const emit = () => {
    onProgress?.({
      loaded: loadedBytes,
      total: fileSize,
      percent: displayedPercent,
      uploadPercent: Math.round(uploadRatio * 100),
      phase
    });
  };

  const stop = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  const start = () => {
    if (timer) return;

    timer = setInterval(() => {
      if (displayedPercent < targetPercent) {
        const delta = Math.max(
          1,
          Math.ceil((targetPercent - displayedPercent) / 6)
        );
        displayedPercent = Math.min(targetPercent, displayedPercent + delta);
        emit();
        return;
      }

      if (
        phase === 'preparing' ||
        phase === 'retrying' ||
        phase === 'confirming'
      ) {
        if (displayedPercent < targetPercent) return;
        if (targetPercent < PROGRESS_RANGES[phase].end) {
          targetPercent = Math.min(
            PROGRESS_RANGES[phase].end,
            targetPercent + 1
          );
          emit();
        }
      }
    }, SMOOTH_TICK_MS);
  };

  const setPhase = (
    nextPhase: ResumeUploadLifecycleStatus,
    nextUploadRatio = uploadRatio
  ) => {
    phase = nextPhase;
    uploadRatio = nextUploadRatio;
    loadedBytes = Math.round(fileSize * uploadRatio);
    targetPercent = mapPhaseProgress(phase, uploadRatio);
    displayedPercent = Math.min(displayedPercent, targetPercent);
    emit();
    start();
  };

  const setUploadBytes = (loaded: number, total: number) => {
    uploadRatio = toUploadRatio(loaded, total);
    loadedBytes = loaded;
    phase = 'uploading';
    targetPercent = mapPhaseProgress('uploading', uploadRatio);
    emit();
    start();
  };

  const complete = () => {
    phase = 'completed';
    uploadRatio = 1;
    loadedBytes = fileSize;
    targetPercent = 100;
    displayedPercent = 100;
    emit();
    stop();
  };

  const dispose = () => {
    stop();
  };

  setPhase('preparing', 0);

  return {
    setPhase,
    setUploadBytes,
    complete,
    dispose
  };
};

const uploadFileToStorage = (
  uploadUrl: string,
  file: File,
  mimeType: string,
  onProgress?: (loaded: number, total: number) => void
): Promise<void> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', mimeType);

    xhr.upload.onprogress = (event) => {
      if (!onProgress) return;

      const total = event.lengthComputable ? event.total : file.size;
      onProgress(event.loaded, total);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(file.size, file.size);
        resolve();
        return;
      }

      reject(
        new Error(xhr.responseText || `Upload failed with status ${xhr.status}`)
      );
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.onabort = () => reject(new Error('Upload cancelled'));

    xhr.send(file);
  });

export const uploadResumeWithPresignedUrl = async <
  TResponse = any,
  TExtra extends Record<string, unknown> = Record<string, never>
>({
  file,
  createPresign,
  confirmUpload,
  extraConfirmPayload,
  onStatusChange,
  onUploadProgress
}: UploadResumeWithPresignedUrlParams<TResponse, TExtra>): Promise<
  ResumeUploadActionResponse<TResponse>
> => {
  const metadata: ResumeUploadMetadata = {
    filename: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size
  };

  const progressReporter = createUploadProgressReporter(
    file.size,
    onUploadProgress
  );

  try {
    onStatusChange?.('preparing');
    progressReporter.setPhase('preparing', 0);

    const presignResponse = await createPresign(metadata);

    if (!presignResponse.success || !presignResponse.data) {
      onStatusChange?.('error');
      progressReporter.dispose();
      return {
        success: false,
        error:
          presignResponse.error ||
          presignResponse.message ||
          'Failed to prepare resume upload'
      };
    }

    let activePresign = presignResponse.data;

    try {
      onStatusChange?.('uploading');
      progressReporter.setPhase('uploading', 0);

      await uploadFileToStorage(
        activePresign.uploadUrl,
        file,
        metadata.mimeType,
        (loaded, total) => progressReporter.setUploadBytes(loaded, total)
      );
    } catch {
      onStatusChange?.('retrying');
      progressReporter.setPhase('retrying', 0);

      const retryPresignResponse = await createPresign(metadata);

      if (!retryPresignResponse.success || !retryPresignResponse.data) {
        onStatusChange?.('error');
        progressReporter.dispose();
        return {
          success: false,
          error:
            retryPresignResponse.error ||
            retryPresignResponse.message ||
            'Failed to refresh resume upload URL'
        };
      }

      activePresign = retryPresignResponse.data;
      onStatusChange?.('uploading');
      progressReporter.setPhase('uploading', 0);

      await uploadFileToStorage(
        activePresign.uploadUrl,
        file,
        metadata.mimeType,
        (loaded, total) => progressReporter.setUploadBytes(loaded, total)
      );
    }

    onStatusChange?.('confirming');
    progressReporter.setPhase('confirming', 1);

    const confirmResponse = await confirmUpload({
      blobName: activePresign.blobName,
      originalName: metadata.filename,
      mimeType: metadata.mimeType,
      size: metadata.size,
      uploadToken: activePresign.uploadToken,
      tokenExpiry: activePresign.tokenExpiry,
      ...(extraConfirmPayload ?? ({} as TExtra))
    });

    onStatusChange?.(confirmResponse.success ? 'completed' : 'error');
    if (confirmResponse.success) {
      progressReporter.complete();
    } else {
      progressReporter.dispose();
    }

    return confirmResponse;
  } catch (error) {
    Sentry.captureException(error, { tags: { area: 'resume-upload' } });
    onStatusChange?.('error');
    progressReporter.dispose();
    return {
      success: false,
      error: resolveErrorMessage(error, 'Resume upload failed')
    };
  }
};