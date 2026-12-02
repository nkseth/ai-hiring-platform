# Frontend Response Handler

A comprehensive response handler utility for managing API responses consistently across your Next.js frontend application. This handler provides standardized success and error handling, toast notifications, and integration with your existing API layer.

## Features

- ✅ Consistent response format handling
- ✅ Automatic toast notifications for success/error states
- ✅ Validation error handling
- ✅ Pagination support
- ✅ Form response handling
- ✅ TypeScript support with full type safety
- ✅ Integration with existing API functions
- ✅ Configurable options for different scenarios

## Basic Usage

### 1. Import the Response Handler

```typescript
import { 
  handleResponse, 
  handleApiCall, 
  responseUtils,
  ApiResponse 
} from '@/lib/response-handler';
```

### 2. Handle API Responses

```typescript
// Basic response handling
const response: ApiResponse<User> = await apiCall();
const userData = handleResponse(response, {
  showSuccessToast: true,
  successToastMessage: 'User loaded successfully!'
});

// Handle with error throwing
const userData = responseUtils.throwOnError(response);

// Handle form responses
const formResult = responseUtils.form(response);
if (formResult.success) {
  // Handle success
} else {
  // Handle validation errors
  console.log(formResult.errors);
}

// Handle paginated responses
const paginatedResult = responseUtils.paginated(response);
if (paginatedResult) {
  const { data, pagination } = paginatedResult;
}
```

### 3. Enhanced API Calls

```typescript
import { fetchData, createData, updateData, deleteData } from '@/lib/api-wrapper';

// Fetch data with automatic toast
const members = await fetchData<Member[]>('/members', {
  showSuccessToast: true,
  successMessage: 'Members loaded!'
});

// Create with form handling
const newMember = await createData('/members', formData, {
  successMessage: 'Member created successfully!'
});

// Update silently
const updatedMember = await updateData(`/members/${id}`, data, {
  showSuccessToast: false
});

// Delete with confirmation
const deleted = await deleteData(`/members/${id}`);
```

## Integration with Existing Code

### Updating Your Member Actions

Here's how to update your existing `member.ts` actions to use the response handler:

```typescript
// src/lib/actions/member.ts
import { handlePaginatedResponse, handleFormResponse } from '@/lib/response-handler';

export const getMembersWithHandler = async (filters: any) => {
  const response = await getMembers(filters);
  
  return handlePaginatedResponse({
    success: !response.error,
    data: response.members || [],
    pagination: response.pagination,
    error: response.error,
    message: response.error ? undefined : 'Members fetched successfully'
  }, {
    showErrorToast: true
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
      error: error.message
    });
  }
};
```

### React Component Usage

```typescript
// In your React components
import { useState } from 'react';
import { fetchData, createData } from '@/lib/api-wrapper';

const MembersComponent = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadMembers = async () => {
    setLoading(true);
    const result = await fetchData('/members', {
      showSuccessToast: false, // Don't show toast for data loading
      errorMessage: 'Failed to load members'
    });
    
    if (result) {
      setMembers(result);
    }
    setLoading(false);
  };

  const handleInviteMember = async (email: string) => {
    const result = await createData('/current-organization/create-join-invite', 
      { email }, 
      {
        successMessage: 'Invitation sent successfully!',
        errorMessage: 'Failed to send invitation'
      }
    );
    
    if (result) {
      loadMembers(); // Refresh the list
    }
  };

  // ... rest of component
};
```

## Configuration Options

### ResponseHandlerOptions

```typescript
interface ResponseHandlerOptions {
  showSuccessToast?: boolean;     // Show success toast (default: false)
  showErrorToast?: boolean;       // Show error toast (default: true)
  successToastMessage?: string;   // Custom success message
  errorToastMessage?: string;     // Custom error message
  redirectOnError?: string;       // Redirect URL on error
  redirectOnSuccess?: string;     // Redirect URL on success
  throwOnError?: boolean;         // Throw error instead of returning null
  silent?: boolean;              // Suppress all toasts
}
```

### Common Usage Patterns

```typescript
// Silent handling (no toasts)
const data = handleResponse(response, { silent: true });

// Throw on error for try/catch handling
try {
  const data = responseUtils.throwOnError(response);
} catch (error) {
  // Handle error
}

// Form validation with custom messages
const result = handleFormResponse(response, {
  showSuccessToast: true,
  successToastMessage: 'Profile updated!',
  errorToastMessage: 'Failed to update profile'
});

// Paginated data loading
const result = handlePaginatedResponse(response);
if (result) {
  const { data, pagination } = result;
  // Use data and pagination info
}
```

## Utility Functions

### Response Status Helpers

```typescript
import { responseStatus } from '@/lib/response-handler';

// Check response status
if (responseStatus.isSuccess(response)) {
  // Handle success
}

if (responseStatus.hasValidationErrors(response)) {
  const errors = responseStatus.getValidationErrors(response);
  // Handle validation errors
}

const errorMessage = responseStatus.getErrorMessage(response);
```

### Creating Custom Handlers

```typescript
import { createResponseHandler } from '@/lib/response-handler';

// Create handler with default options
const silentHandler = createResponseHandler({
  showSuccessToast: false,
  showErrorToast: false
});

// Use the custom handler
const data = silentHandler(response);
```

## Toast Integration

This response handler uses `sonner` for toast notifications. Make sure you have the toast provider set up in your application:

```typescript
// In your layout or app component
import { Toaster } from 'sonner';

export default function Layout({ children }) {
  return (
    <>
      {children}
      <Toaster position="top-right" />
    </>
  );
}
```

## Error Handling Patterns

### 1. Form Validation Errors

```typescript
const result = responseUtils.form(response);
if (!result.success && result.errors) {
  // Handle field-specific validation errors
  result.errors.forEach(error => {
    console.log(`${error.field}: ${error.message}`);
  });
}
```

### 2. Network Errors

```typescript
const data = await handleApiCall(async () => {
  return await authGet('/api/data');
}, {
  errorMessage: 'Network error occurred. Please try again.',
  showErrorToast: true
});
```

### 3. Authentication Errors

The response handler integrates with your existing token validation system and will handle authentication errors appropriately.

## Best Practices

1. **Use appropriate toast settings**: Don't show success toasts for data loading, but do show them for actions like create/update/delete.

2. **Handle validation errors**: Use `handleFormResponse` for form submissions to properly handle validation errors.

3. **Provide meaningful messages**: Customize success and error messages to be user-friendly and contextual.

4. **Use silent mode for background operations**: Use `silent: true` for operations that shouldn't interrupt the user experience.

5. **Leverage TypeScript**: Use proper typing with `ApiResponse<T>` for better type safety.

6. **Handle loading states**: Combine with loading states for better UX:

```typescript
const [loading, setLoading] = useState(false);

const handleAction = async () => {
  setLoading(true);
  try {
    await createData('/api/resource', data);
  } finally {
    setLoading(false);
  }
};
```

This response handler provides a solid foundation for consistent API response handling throughout your application while maintaining flexibility for different use cases.
