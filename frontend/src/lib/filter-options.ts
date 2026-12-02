// Helper function to create filter options from data
export function createFilterOptions<T>(
  data: T[],
  accessor: keyof T,
  labelFormatter?: (value: T[keyof T]) => string
) {
  const uniqueValues = Array.from(
    new Set(data.map((item) => item[accessor]).filter(Boolean))
  );

  return uniqueValues.map((value) => ({
    label: labelFormatter ? labelFormatter(value) : String(value),
    value: String(value),
    count: data.filter((item) => item[accessor] === value).length
  }));
}

// Predefined filter options for common use cases
export const statusOptions = [
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' }
];

export const categoryOptions = [
  { label: 'Startup', value: 'STARTUP' },
  { label: 'SME', value: 'SME' },
  { label: 'Enterprise', value: 'ENTERPRISE' },
  { label: 'Non-Profit', value: 'NON_PROFIT' }
];

export const documentFormatOptions = [
  { label: 'PDF', value: 'pdf' },
  { label: 'JPG', value: 'jpg' },
  { label: 'JPEG', value: 'jpeg' },
  { label: 'PNG', value: 'png' },
  { label: 'DOC', value: 'doc' },
  { label: 'DOCX', value: 'docx' }
];

export const countryOptions = [
  { label: 'United States', value: 'US' },
  { label: 'Canada', value: 'CA' },
  { label: 'United Kingdom', value: 'UK' },
  { label: 'Australia', value: 'AU' },
  { label: 'Germany', value: 'DE' },
  { label: 'France', value: 'FR' }
];
