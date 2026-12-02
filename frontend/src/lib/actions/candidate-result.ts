'use server'

import { auth } from '@/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Response type for consistent return values
type ActionResponse<T = any> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

export const getCandidateAssessmentResult = async (assessmentId: number, candidateId: number): Promise<ActionResponse> => {
  try {
     const session:any = await auth();
     const currOrgId =session?.user?.currentOrganizationId;
     const response = await fetch(`${API_BASE_URL}/candidates/assessments/${assessmentId}/${candidateId}/result?currentOrgId=${currOrgId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Add your auth headers here if using authPost
        Authorization: `Bearer ${session.accessToken}` // Replace with your auth method
      },
      body: JSON.stringify({
        assessment_id: assessmentId,
        candidate_id: candidateId,
        format_type: 1
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Download failed' }));
      return {
        success: false,
        error: error.error || `HTTP ${response.status}: Failed to get assessment result`
      };
    }

    // Get the arrayBuffer from response
    const arrayBuffer = await response.arrayBuffer();
    
    // Get filename from Content-Disposition header or create a default one
    const contentDisposition = response.headers.get('content-disposition');
    let filename = `assessment_${assessmentId}_candidate_${candidateId}_result.pdf`; // Default filename
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/['"]/g, '');
      }
    }

    // Convert arrayBuffer to base64 for JSON transport
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    
    return {
      success: true,
      message: 'File data retrieved successfully',
      data: {
        filename,
        content: base64,
        mimeType: 'application/pdf'
      }
    };

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to download assessment result'
    };
  }
};

export const uploadBulkQuestions = async (
  file: File,
  options?: {
    assessmentId?: number;
    questionType?: string;
    createGroup?: string;
    groupName?: string;
  }
): Promise<ActionResponse> => {
  try {
    const session: any = await auth();
    const formData = new FormData();

    const currOrgId =session?.user?.currentOrganizationId;
    // Backend expects 'question_excel' as the file field name
    formData.append('question_excel', file, file.name);
    
    // Add required fields with defaults if not provided
    formData.append('question_type', options?.questionType || '2');
    formData.append('create_group', options?.createGroup || 'true');
    formData.append('group_name', options?.groupName || 'Codex_MCQ_Question_Template');
    
    if (options?.assessmentId) {
      formData.append('assessmentId', options.assessmentId.toString());
    }

    const response = await fetch(`${API_BASE_URL}/candidates/questions/bulk-upload?currentOrgId=${currOrgId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.accessToken}`
        // Do NOT set Content-Type for FormData; browser will set correct boundary
      },
      body: formData
    });

    // Check if response has content and is JSON
    const contentType = response.headers.get('content-type');
    let result = null;
    
    if (contentType && contentType.includes('application/json')) {
      const text = await response.text();
      if (text.trim()) {
        try {
          result = JSON.parse(text);
        } catch (parseError) {
          // If JSON parsing fails, treat as plain text success
          result = { message: text };
        }
      }
    }

    if (!response.ok) {
      return {
        success: false,
        error: result?.message || result?.error || `HTTP ${response.status}: Failed to upload questions`
      };
    }

    return {
      success: true,
      message: result?.message || 'Questions uploaded successfully!',
      data: result?.data || "Questions uploaded successfully!"
    };

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload questions file'
    };
  }
}