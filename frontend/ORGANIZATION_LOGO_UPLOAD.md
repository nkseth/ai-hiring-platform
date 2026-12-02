# Organization Logo Upload Implementation

## Summary

This document outlines the implementation of the organization logo upload feature, which allows users to upload and update their organization's logo from the organization details page.

## Changes Made

### 1. Fixed `updateOrganizationLogo` Function
**File**: `src/lib/actions/organization.ts`

- Updated the function to properly handle the backend response format
- Added proper error handling with consistent error/success response structure
- Added path revalidation to refresh the page data after logo upload
- The function now correctly calls the `/organizations/:id/logo` endpoint

**Key changes**:
```typescript
export const updateOrganizationLogo = async (
  organizationId: string,
  formData: FormData
): Promise<any> => {
  try {
    const res = await authPostFormData(
      `/organizations/${organizationId}/logo`,
      formData
    );
    
    if (res.error) {
      return {
        error: true,
        message: res.message || 'Failed to upload organization logo'
      };
    }
    
    revalidatePath('/dashboard/organizations');
    revalidatePath(`/dashboard/organizations/${organizationId}/view`);
    
    return {
      error: false,
      data: res.data
    };
  } catch (error) {
    return {
      error: true,
      message: error instanceof Error ? error.message : 'Logo upload failed'
    };
  }
};
```

### 2. Created Logo Upload Component
**File**: `src/features/organizations/components/organization-logo-upload.tsx`

A new reusable component that provides:
- Logo preview with avatar fallback showing organization initials
- File selection with validation
- Upload progress indication
- Client-side file validation (type and size)
- Image preview before upload
- Cancel functionality to reset selection

**Features**:
- Supported formats: JPG, PNG, GIF, SVG, WEBP
- Maximum file size: 2MB
- Shows current logo if available
- Displays organization initials as fallback
- Real-time preview of selected image
- Upload/Cancel action buttons
- Success/error toast notifications

### 3. Updated Organization View Page
**File**: `src/app/[locale]/dashboard/organizations/[organizationId]/view/page.tsx`

- Added the `OrganizationLogoUpload` component to the organization details page
- Changed layout to a 2-column grid (logo upload on left, general info on right)
- Fixed data handling to properly work with the ActionResponse type from `getOrganization`

**Layout**:
```
+-----------------------------------+-----------------------------------+
|                                   |                                   |
|  Organization Logo Upload         |  General Information             |
|  - Avatar with logo/initials      |  - Organization Name             |
|  - Choose/Upload/Cancel buttons   |  - Organization ID               |
|  - File requirements              |  - Email, Domain                 |
|                                   |  - Industry, Category            |
|                                   |  - Unique ID, Created At         |
+-----------------------------------+-----------------------------------+
```

## Backend Route Alignment

The implementation aligns with the backend route:
- **Endpoint**: `POST /organizations/:id/logo`
- **Authentication**: Required (preValidation: authenticate)
- **File validation**: 
  - Allowed types: jpg, jpeg, png, gif, svg, webp
  - Max size: 2MB
- **Permissions**: Maintainer or member of the organization
- **Storage**: Azure Blob Storage with unique file names
- **Response**: Updated organization object with logo URL

## Usage

1. Navigate to the organization details page
2. Click "Choose Image" to select a logo file
3. Preview the selected image
4. Click "Upload Logo" to save
5. Or click "Cancel" to discard the selection

The logo will be updated immediately and reflected across the application after a successful upload.

## Error Handling

The implementation handles various error scenarios:
- Invalid file types
- Files exceeding size limit
- Network errors during upload
- Authentication/permission errors
- Backend validation failures

All errors are displayed to the user via toast notifications.

## File Structure

```
src/
├── lib/
│   └── actions/
│       └── organization.ts          # Updated updateOrganizationLogo
├── features/
│   └── organizations/
│       └── components/
│           └── organization-logo-upload.tsx  # New component
└── app/
    └── [locale]/
        └── dashboard/
            └── organizations/
                └── [organizationId]/
                    └── view/
                        └── page.tsx  # Updated view page
```

## Next Steps (Optional Enhancements)

1. Add image cropping functionality before upload
2. Add drag-and-drop file upload support
3. Add logo removal functionality
4. Show upload progress percentage
5. Add multiple file format optimization (auto-convert to optimal format)
6. Add logo usage guidelines/recommendations
