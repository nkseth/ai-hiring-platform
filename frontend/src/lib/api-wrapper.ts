/**
 * Example usage of the frontend response handler
 * This file demonstrates how to integrate the response handler with your existing API calls
 */

import { handleApiCall, ApiResponse } from '@/lib/response-handler';
import { authGet, authPost, authPut, authDelete } from '@/lib/api';

/**
 * Enhanced API wrapper functions that use the response handler
 */

/**
 * Fetch data with response handling
 * @param url - API endpoint URL
 * @param options - Response handler options
 */
export const fetchData = async <T = any>(
  url: string,
  options?: {
    showSuccessToast?: boolean;
    showErrorToast?: boolean;
    successMessage?: string;
    errorMessage?: string;
    silent?: boolean;
  }
) => {
  return handleApiCall(async () => {
    const response = await authGet(url);
    // Transform the response to match our ApiResponse interface
    return {
      success: !response.error,
      data: response.data,
      error: response.error ? response.message : undefined,
      status: response.status,
      message: response.error ? undefined : 'Data fetched successfully'
    } as ApiResponse<T>;
  }, {
    showSuccessToast: options?.showSuccessToast,
    showErrorToast: options?.showErrorToast ?? true,
    successToastMessage: options?.successMessage,
    errorToastMessage: options?.errorMessage,
    silent: options?.silent
  });
};

/**
 * Create data with response handling
 * @param url - API endpoint URL  
 * @param data - Data to create
 * @param options - Response handler options
 */
export const createData = async <T = any>(
  url: string,
  data: any,
  options?: {
    showSuccessToast?: boolean;
    successMessage?: string;
    errorMessage?: string;
  }
) => {
  return handleApiCall(async () => {
    const response = await authPost(url, data);
    return {
      success: !response.error,
      data: response.data,
      error: response.error ? response.message : undefined,
      status: response.status,
      message: response.error ? undefined : 'Data created successfully'
    } as ApiResponse<T>;
  }, {
    showSuccessToast: options?.showSuccessToast ?? true,
    successToastMessage: options?.successMessage || 'Successfully created!',
    errorToastMessage: options?.errorMessage
  });
};

/**
 * Update data with response handling
 * @param url - API endpoint URL
 * @param data - Data to update
 * @param options - Response handler options
 */
export const updateData = async <T = any>(
  url: string,
  data: any,
  options?: {
    showSuccessToast?: boolean;
    successMessage?: string;
    errorMessage?: string;
  }
) => {
  return handleApiCall(async () => {
    const response = await authPut(url, data);
    return {
      success: !response.error,
      data: response.data,
      error: response.error ? response.message : undefined,
      status: response.status,
      message: response.error ? undefined : 'Data updated successfully'
    } as ApiResponse<T>;
  }, {
    showSuccessToast: options?.showSuccessToast ?? true,
    successToastMessage: options?.successMessage || 'Successfully updated!',
    errorToastMessage: options?.errorMessage
  });
};

/**
 * Delete data with response handling
 * @param url - API endpoint URL
 * @param options - Response handler options
 */
export const deleteData = async (
  url: string,
  options?: {
    showSuccessToast?: boolean;
    successMessage?: string;
    errorMessage?: string;
  }
) => {
  return handleApiCall(async () => {
    const response = await authDelete(url);
    return {
      success: !response.error,
      data: response.data,
      error: response.error ? response.message : undefined,
      status: response.status,
      message: response.error ? undefined : 'Data deleted successfully'
    } as ApiResponse;
  }, {
    showSuccessToast: options?.showSuccessToast ?? true,
    successToastMessage: options?.successMessage || 'Successfully deleted!',
    errorToastMessage: options?.errorMessage
  });
};

/**
 * Example usage in a React component
 */

// In your React components:
/*

import { fetchData, createData, updateData, deleteData } from '@/lib/api-wrapper';
import { responseUtils } from '@/lib/response-handler';

const ExampleComponent = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  // Fetch data with success toast
  const loadData = async () => {
    setLoading(true);
    const result = await fetchData('/members', {
      showSuccessToast: true,
      successMessage: 'Members loaded successfully!'
    });
    
    if (result) {
      setData(result);
    }
    setLoading(false);
  };

  // Create with form validation handling
  const handleCreate = async (formData) => {
    const result = await createData('/members', formData, {
      successMessage: 'Member created successfully!'
    });
    
    if (result) {
      // Handle successful creation
      loadData(); // Refresh data
    }
  };

  // Update with silent error handling
  const handleUpdate = async (id, formData) => {
    const result = await updateData(`/members/${id}`, formData);
    
    if (result) {
      // Handle successful update
      setData(prev => ({ ...prev, ...result }));
    }
  };

  // Delete with confirmation
  const handleDelete = async (id) => {
    const confirmed = window.confirm('Are you sure you want to delete this member?');
    if (confirmed) {
      const result = await deleteData(`/members/${id}`);
      
      if (result !== null) { // null means error occurred
        loadData(); // Refresh data
      }
    }
  };

  return (
    // Your component JSX
  );
};

*/

/**
 * Example usage with your existing member actions
 */

// Update your existing member.ts actions to use the response handler:
/*

import { handleFormResponse, handlePaginatedResponse } from '@/lib/response-handler';

export const getMembersWithHandler = async (filters: any) => {
  const response = await getMembers(filters);
  
  // Handle the response with pagination
  return handlePaginatedResponse({
    success: !response.error,
    data: response.members || [],
    pagination: response.pagination,
    error: response.error,
    message: response.error ? undefined : 'Members fetched successfully'
  });
};

export const inviteMemberWithHandler = async (email: string) => {
  try {
    const result = await inviteMember(email);
    return handleFormResponse({
      success: true,
      data: result,
      message: 'Invitation sent successfully!'
    }, {
      showSuccessToast: true
    });
  } catch (error: any) {
    return handleFormResponse({
      success: false,
      error: error.message,
      message: error.message
    });
  }
};

*/

// Export the enhanced API functions
const apiWrapper = {
  fetchData,
  createData,
  updateData,
  deleteData
};

export default apiWrapper;
