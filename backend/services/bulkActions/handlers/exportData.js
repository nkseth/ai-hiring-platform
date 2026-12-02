/**
 * Export Data Service
 * Generates CSV export of candidates directly (no worker needed).
 * Used by the /export endpoint to stream CSV to the client.
 */

const DEFAULT_FIELDS = ['name', 'email', 'phone', 'currentStage', 'stageStatus', 'experience', 'currentCompany', 'currentPosition', 'createdAt'];

/**
 * CSV escape function
 */
function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Build a single export row from a candidate record
 */
function buildExportRow(candidate, fields) {
  const row = {};
  for (const field of fields) {
    if (field === 'name') {
      row.name = candidate.name || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim();
    } else if (field === 'appliedAt') {
      row.appliedAt = candidate.createdAt ? new Date(candidate.createdAt).toISOString() : '';
    } else if (field === 'createdAt' || field === 'updatedAt') {
      row[field] = candidate[field] ? new Date(candidate[field]).toISOString() : '';
    } else {
      row[field] = candidate[field] ?? '';
    }
  }
  return row;
}

/**
 * Human-readable header labels for CSV columns
 */
const HEADER_LABELS = {
  name: 'Name',
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'Email',
  phone: 'Phone',
  currentStage: 'Current Stage',
  stageStatus: 'Stage Status',
  experience: 'Experience (years)',
  expectedSalary: 'Expected Salary',
  currentCompany: 'Current Company',
  currentPosition: 'Current Position',
  skills: 'Skills',
  education: 'Education',
  jobFitScore: 'Job Fit Score',
  overAllScore: 'Overall Score',
  riskStatus: 'Risk Status',
  createdAt: 'Applied At',
  updatedAt: 'Last Updated',
  appliedAt: 'Applied At',
};

/**
 * Generate CSV string from a list of candidates
 * @param {Array} candidates - Array of candidate records from DB
 * @param {Array<string>} fields - Fields to include in export
 * @returns {string} CSV string ready for download
 */
export function generateCsv(candidates, fields) {
  const cols = fields || DEFAULT_FIELDS;

  if (!candidates || candidates.length === 0) {
    // Return header-only CSV
    const header = cols.map((col) => escapeCsv(HEADER_LABELS[col] || col)).join(',');
    return header + '\n';
  }

  const header = cols.map((col) => escapeCsv(HEADER_LABELS[col] || col)).join(',');

  const lines = candidates.map((candidate) => {
    const row = buildExportRow(candidate, cols);
    return cols.map((col) => escapeCsv(row[col])).join(',');
  });

  return [header, ...lines].join('\n');
}

/**
 * Allowed fields that can be exported (whitelist for security)
 */
export const ALLOWED_EXPORT_FIELDS = [
  'name', 'firstName', 'lastName', 'email', 'phone',
  'currentStage', 'stageStatus', 'riskStatus',
  'experience', 'expectedSalary', 'currentCompany', 'currentPosition',
  'skills', 'education',
  'jobFitScore', 'overAllScore',
  'createdAt', 'updatedAt', 'appliedAt',
];

export { DEFAULT_FIELDS };
