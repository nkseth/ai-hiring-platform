'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Loader2,
  Download,
  X,
  FileText,
  ImageIcon,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  ExternalLink
} from 'lucide-react';
import { getFileAccess, getFileAccessAdmin } from '@/lib/actions/admin/verification-request';

interface FileViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  attachmentPath: string;
  attachmentName: string;
  contentType?: string | null;
  attachmentOrganizationId: number;
}

export function FileViewerDialog({
  open,
  onOpenChange,
  attachmentPath,
  attachmentName,
  contentType,
  attachmentOrganizationId
}: FileViewerDialogProps) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1.0);
  const [rotation, setRotation] = useState(0);

  // File type detection
  const getFileExtension = (filename: string) => {
    return filename.split('.').pop()?.toLowerCase() || '';
  };

  const isImageFile = (filename: string) => {
    const ext = getFileExtension(filename);
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext);
  };

  const isPdfFile = (filename: string) => {
    const ext = getFileExtension(filename);
    return ext === 'pdf';
  };

  const isDocFile = (filename: string) => {
    const ext = getFileExtension(filename);
    return ['docx', 'doc', 'pptx', 'ppt', 'xlsx', 'xls'].includes(ext);
  };

  const isTextFile = (filename: string) => {
    const ext = getFileExtension(filename);
    return ['txt', 'csv', 'json', 'xml', 'html', 'css', 'js', 'ts'].includes(
      ext
    );
  };

  const isSupportedFile = (filename: string) => {
    return (
      isImageFile(filename) ||
      isPdfFile(filename) ||
      isDocFile(filename) ||
      isTextFile(filename)
    );
  };

  const fetchFileUrl = useCallback(async () => {
    if (!isSupportedFile(attachmentName)) {
      setError(`Unsupported file format. File: ${attachmentName}`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await getFileAccessAdmin(attachmentPath, attachmentOrganizationId  );
      setFileUrl(response.url);
    } catch (err) {
      setError('Failed to load file');
      console.error('Error getting file access:', err);
    } finally {
      setLoading(false);
    }
  }, [attachmentPath, attachmentName]);

  useEffect(() => {
    if (open && attachmentPath) {
      fetchFileUrl();
    }

    return () => {
      setScale(1.0);
      setRotation(0);
      setFileUrl(null);
      setError(null);
    };
  }, [open, attachmentPath, fetchFileUrl]);

  const handleDownload = async () => {
    if (!fileUrl) return;

    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachmentName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      window.open(fileUrl, '_blank');
    }
  };

  const handleOpenInNewTab = () => {
    if (fileUrl) {
      window.open(fileUrl, '_blank');
    }
  };

  const zoomIn = () => {
    setScale((prevScale) => Math.min(prevScale + 0.25, 3));
  };

  const zoomOut = () => {
    setScale((prevScale) => Math.max(prevScale - 0.25, 0.5));
  };

  const rotate = () => {
    setRotation((prevRotation) => (prevRotation + 90) % 360);
  };

  const resetView = () => {
    setScale(1.0);
    setRotation(0);
  };

  const renderFileContent = () => {
    if (loading) {
      return (
        <div className='flex h-[60vh] items-center justify-center'>
          <div className='flex items-center space-x-3'>
            <Loader2 className='h-8 w-8 animate-spin' />
            <span className='text-lg'>Loading file...</span>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className='flex h-[60vh] flex-col items-center justify-center space-y-4'>
          <FileText className='text-muted-foreground h-16 w-16' />
          <p className='text-muted-foreground max-w-md text-center'>{error}</p>
          <div className='flex gap-2'>
            <Button onClick={handleDownload} variant='outline'>
              <Download className='mr-2 h-4 w-4' />
              Download File
            </Button>
            <Button onClick={() => onOpenChange(false)} variant='outline'>
              Close
            </Button>
          </div>
        </div>
      );
    }

    if (!fileUrl) {
      return (
        <div className='flex h-[60vh] flex-col items-center justify-center space-y-4'>
          <FileText className='text-muted-foreground h-16 w-16' />
          <p className='text-muted-foreground'>No file to display</p>
        </div>
      );
    }

    // Image files
    if (isImageFile(attachmentName)) {
      return (
        <div className='flex flex-col space-y-4'>
          {/* Image Controls */}
          <Card>
            <CardContent className='flex flex-wrap items-center justify-between gap-2 p-3'>
              <div className='flex items-center gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={zoomOut}
                  disabled={scale <= 0.5}
                >
                  <ZoomOut className='h-4 w-4' />
                </Button>
                <span className='min-w-[60px] text-center text-sm font-medium'>
                  {Math.round(scale * 100)}%
                </span>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={zoomIn}
                  disabled={scale >= 3}
                >
                  <ZoomIn className='h-4 w-4' />
                </Button>
                <Button variant='outline' size='sm' onClick={rotate}>
                  <RotateCw className='h-4 w-4' />
                </Button>
                <Button variant='outline' size='sm' onClick={resetView}>
                  <Maximize2 className='h-4 w-4' />
                </Button>
              </div>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleOpenInNewTab}
                >
                  <ExternalLink className='mr-2 h-4 w-4' />
                  Open
                </Button>
                <Button variant='outline' size='sm' onClick={handleDownload}>
                  <Download className='mr-2 h-4 w-4' />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Image Display */}
          <div
            className='bg-muted/20 flex justify-center overflow-auto rounded-lg border p-4'
            style={{ maxHeight: '65vh' }}
          >
            <img
              src={fileUrl || '/placeholder.svg'}
              alt={attachmentName}
              className='max-w-full object-contain shadow-lg transition-transform'
              style={{
                transform: `scale(${scale}) rotate(${rotation}deg)`,
                transformOrigin: 'center'
              }}
              onError={() => setError('Failed to load image')}
            />
          </div>
        </div>
      );
    }

    // PDF files - Using iframe with Google Docs viewer
    if (isPdfFile(attachmentName)) {
      const encodedUrl = encodeURIComponent(fileUrl);
      const googleDocsUrl = `https://docs.google.com/viewer?url=${encodedUrl}&embedded=true`;

      return (
        <div className='flex flex-col space-y-4'>
          {/* PDF Controls */}
          <Card>
            <CardContent className='flex flex-wrap items-center justify-between gap-2 p-3'>
              <div className='flex items-center gap-2'>
                <FileText className='h-5 w-5' />
                <span className='font-medium'>PDF Document</span>
              </div>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleOpenInNewTab}
                >
                  <ExternalLink className='mr-2 h-4 w-4' />
                  Open in New Tab
                </Button>
                <Button variant='outline' size='sm' onClick={handleDownload}>
                  <Download className='mr-2 h-4 w-4' />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* PDF Display */}
          <div className='rounded-lg border' style={{ height: '65vh' }}>
            <iframe
              src={googleDocsUrl}
              className='h-full w-full rounded-lg'
              title={attachmentName}
              onError={() => {
                setError('PDF preview not available. Please download to view.');
              }}
            />
          </div>

          <div className='text-center'>
            <p className='text-muted-foreground mb-2 text-sm'>
              Having trouble viewing the PDF? Try opening in a new tab or
              downloading the file.
            </p>
          </div>
        </div>
      );
    }

    // DOC/DOCX and other Office files
    if (isDocFile(attachmentName)) {
      const encodedUrl = encodeURIComponent(fileUrl);
      const officeViewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodedUrl}`;
      const googleDocsUrl = `https://docs.google.com/viewer?url=${encodedUrl}&embedded=true`;

      return (
        <div className='flex flex-col space-y-4'>
          {/* Document Controls */}
          <Card>
            <CardContent className='flex items-center justify-between p-3'>
              <div className='flex items-center gap-2'>
                <FileText className='h-5 w-5' />
                <span className='font-medium'>Office Document</span>
              </div>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleOpenInNewTab}
                >
                  <ExternalLink className='mr-2 h-4 w-4' />
                  Open
                </Button>
                <Button variant='outline' size='sm' onClick={handleDownload}>
                  <Download className='mr-2 h-4 w-4' />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Document Display - Try Office viewer first, fallback to Google Docs */}
          <div className='space-y-4'>
            <div
              className='rounded-lg border bg-white'
              style={{ height: '65vh' }}
            >
              <iframe
                src={officeViewerUrl}
                className='h-full w-full rounded-lg'
                title={attachmentName}
                onError={() => {
                  // Fallback to Google Docs viewer
                  const iframe = document.querySelector(
                    'iframe[title="' + attachmentName + '"]'
                  ) as HTMLIFrameElement;
                  if (iframe) {
                    iframe.src = googleDocsUrl;
                  }
                }}
              />
            </div>

            <div className='text-center'>
              <p className='text-muted-foreground mb-2 text-sm'>
                Having trouble viewing the document? Try downloading the file or
                opening in a new tab.
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Text files
    if (isTextFile(attachmentName)) {
      return (
        <div className='flex flex-col space-y-4'>
          {/* Text Controls */}
          <Card>
            <CardContent className='flex items-center justify-between p-3'>
              <div className='flex items-center gap-2'>
                <FileText className='h-5 w-5' />
                <span className='font-medium'>Text File</span>
              </div>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={handleOpenInNewTab}
                >
                  <ExternalLink className='mr-2 h-4 w-4' />
                  Open
                </Button>
                <Button variant='outline' size='sm' onClick={handleDownload}>
                  <Download className='mr-2 h-4 w-4' />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Text Display */}
          <div className='rounded-lg border' style={{ height: '65vh' }}>
            <iframe
              src={fileUrl}
              className='h-full w-full rounded-lg'
              title={attachmentName}
              onError={() => setError('Text file preview not available')}
            />
          </div>
        </div>
      );
    }

    return (
      <div className='flex flex-col items-center justify-center space-y-4'>
        <FileText className='text-muted-foreground h-16 w-16' />
        <p className='text-muted-foreground text-center'>
          File preview not available for this format
        </p>
        <div className='flex gap-2'>
          <Button onClick={handleOpenInNewTab} variant='outline'>
            <ExternalLink className='mr-2 h-4 w-4' />
            Open in New Tab
          </Button>
          <Button onClick={handleDownload} variant='outline'>
            <Download className='mr-2 h-4 w-4' />
            Download File
          </Button>
        </div>
      </div>
    );
  };

  const getFileIcon = () => {
    if (isImageFile(attachmentName)) {
      return <ImageIcon className='h-5 w-5' />;
    }
    return <FileText className='h-5 w-5' />;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
        <DialogHeader className='flex-shrink-0 space-y-2 pb-4'>
          <div className='flex items-center justify-between'>
            <DialogTitle className='flex items-center gap-2 text-xl'>
              {getFileIcon()}
              <span className='max-w-[300px] truncate sm:max-w-[400px]'>
                {attachmentName}
              </span>
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className='flex-1 overflow-hidden'>{renderFileContent()}</div>
      </DialogContent>
    </Dialog>
  );
}
