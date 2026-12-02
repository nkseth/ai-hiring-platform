'use server';

import * as Sentry from '@sentry/nextjs';
import { auth } from '@/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export async function uploadFile({
  fileData,
  fileName,
  fileType,
  fileSize,
  documentType
}: {
  fileData: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  documentType: string;
}) {
  const session = await auth();

  if (!session?.accessToken) {
    throw new Error('No authentication token available');
  }

  try {
    // Match the structure expected by the backend
    const response = await fetch(
      `${API_BASE_URL}/current-organization/upload-file/attachment`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json' // Use JSON instead of multipart/form-data
        },
        body: JSON.stringify({
          file: fileData, // Send base64 data directly
          name: { value: fileName }, // Backend expects name.value
          size: { value: fileSize.toString() }, // Backend expects size.value as string
          documentType: documentType,
          fileType: fileType
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage =
        errorData.error || `Upload failed: ${response.status}`;
      console.error('Upload error details:', errorData);
      throw new Error(errorMessage);
    }

    return response.json();
  } catch (error) {
    console.error('File upload error:', error);
    Sentry.captureException(error, { tags: { area: 'upload' }, extra: { fileName, fileType, fileSize, documentType } });
    throw error;
  }
}
