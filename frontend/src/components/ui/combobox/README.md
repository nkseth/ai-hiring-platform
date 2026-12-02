# Combobox Components

This directory contains optimized combobox components with improved state persistence and default value handling.

## Key Improvements

### 1. **Fixed State Persistence**
- Values now persist correctly when navigating between form steps
- Default values are properly displayed
- Selected values remain visible after selection

### 2. **Better Selection Behavior**
- No longer toggles/unchecks when clicking on already selected item (by default)
- Added `allowDeselect` prop for components that need toggle behavior
- Consistent selection experience across all comboboxes

### 3. **Improved Value Handling**
- Proper fallback to display raw value if option not found in list
- Better memoization of selected options
- Consistent value prop handling

## Components

### AssessmentCombobox
```tsx
<AssessmentCombobox
  value={assessmentId}
  onValueChange={setAssessmentId}
  placeholder="Select Assessment"
  searchPlaceholder="Search assessments..."
  allowDeselect={true} // Default: true for assessments
/>
```

### MetadataCombobox
```tsx
<MetadataCombobox
  value={selectedValue}
  onValueChange={setValue}
  placeholder="Select option"
  searchPlaceholder="Search options..."
  fetchOptions={fetchMetadataOptions}
  allowDeselect={false} // Default: false for required fields
/>
```

### LocationCombobox
```tsx
<LocationCombobox
  value={location}
  onValueChange={setLocation}
  onSelectionChange={setSelectedLocation} // Optional callback with full object
  placeholder="Select location"
  searchPlaceholder="Search locations..."
  fetchOptions={fetchLocations}
  allowDeselect={false}
/>
```

### JobTitleCombobox
```tsx
<JobTitleCombobox
  value={jobTitle}
  onValueChange={setJobTitle}
  placeholder="Select job title"
  searchPlaceholder="Search job titles..."
  fetchOptions={fetchJobTitles}
  allowDeselect={false}
/>
```

### TimezoneCombobox
```tsx
<TimezoneCombobox
  value={timezone}
  onValueChange={setTimezone}
  timezones={timezoneList}
  placeholder="Select timezone"
  searchPlaceholder="Search timezones..."
  allowDeselect={false}
/>
```

### JobsCombobox
```tsx
<JobsCombobox
  value={selectedJobId}
  onValueChange={setSelectedJobId}
  placeholder="Select job"
  searchPlaceholder="Search jobs..."
  fetchJobs={fetchJobsList}
  allowDeselect={false}
/>
```

## Usage in Multi-Step Forms

For multi-step forms where state persistence is crucial:

```tsx
const [formData, setFormData] = useState({
  category: '',
  location: '',
  jobTitle: '',
  // ... other fields
});

// Step 1
<MetadataCombobox
  value={formData.category}
  onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
  placeholder="Select category"
  fetchOptions={fetchCategories}
  allowDeselect={false} // Prevents accidental deselection
/>

// When user navigates back to Step 1, the selected value will be displayed correctly
```

## Props Reference

### Common Props (All Comboboxes)
- `value`: The current selected value
- `onValueChange`: Callback when value changes
- `placeholder`: Text shown when no value selected
- `searchPlaceholder`: Placeholder for search input
- `disabled`: Whether the component is disabled
- `error`: Whether to show error styling
- `allowDeselect`: Whether clicking selected item deselects it (default: false)

### Component-Specific Props

#### LocationCombobox
- `onSelectionChange`: Callback with full selected object
- `className`: Additional CSS classes

#### TimezoneCombobox
- `timezones`: Array of timezone objects
- `className`: Additional CSS classes

#### MetadataCombobox/LocationCombobox/JobsCombobox
- `fetchOptions`: Function to fetch options from API

#### JobTitleCombobox
- `fetchOptions`: Function to fetch job titles (with search term)

## Migration Guide

If you're upgrading from the old comboboxes:

1. **Remove toggle logic**: The new comboboxes don't toggle by default
2. **Add allowDeselect**: If you need toggle behavior, set `allowDeselect={true}`
3. **Update value handling**: The comboboxes now better handle displaying values that aren't in the options list
4. **Check imports**: Use the new centralized exports from `./combobox/index.ts`

## Best Practices

1. **Required Fields**: Use `allowDeselect={false}` for required form fields
2. **Optional Fields**: Use `allowDeselect={true}` for optional selections
3. **State Management**: Use controlled components with proper state management
4. **Error Handling**: Provide proper error states and loading states
5. **Accessibility**: All comboboxes include proper ARIA attributes
