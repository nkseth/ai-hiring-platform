/**
 * Job utility functions for job management
 * Handles unique ID generation, email generation, and validation
 */

import crypto from 'crypto';

/**
 * Generate a unique job identifier
 * Format: {ORG_ID}-{SHORT_CODE}
 * Example: 123-A7B9C2
 * 
 * @param {number} organizationId - Organization ID
 * @returns {string} Unique job identifier
 */
export const generateJobUniqueId = (organizationId) => {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6 char random
  return `${organizationId}-${random}`;
};

/**
 * Generate a unique email for job applications
 * Format: {unique_id}@hireflow.example.com
 * Example: 123-a7b9c2@hireflow.example.com
 * 
 * @param {string} uniqueId - Job unique identifier (optional)
 * @param {number} jobId - Job ID (fallback if uniqueId not available)
 * @param {number} organizationId - Organization ID (fallback)
 * @returns {string} Unique job email
 */
export const generateJobEmail = (uniqueId, jobId = null, organizationId = null) => {
  if (uniqueId) {
    // Convert uniqueId to lowercase and keep hyphens for readability
    const sanitizedId = uniqueId.toLowerCase().replace(/[^a-z0-9-]/g, '');
    return `${sanitizedId}@hireflow.example.com`;
  }
  
  // Fallback for legacy jobs without uniqueId
  if (jobId && organizationId) {
    const timestamp = Date.now().toString(36);
    return `${process.env.ENV_NAME ?? ""}${organizationId}-${jobId}-${timestamp}@hireflow.example.com`;
  }
  
  throw new Error('Either uniqueId or both jobId and organizationId must be provided');
};

/**
 * Validate if all required fields are present for publishing a job
 * 
 * @param {Object} job - Job object (should include OrgHiringFlow relation with hiringFlowStages)
 * @returns {Object} { isValid: boolean, missingFields: string[] }
 */
export const validateJobForPublishing = (job) => {
  const requiredFields = [
    { field: 'title', label: 'Job Title' },
    { field: 'description', label: 'Job Description' },
    { field: 'location', label: 'Location' },
    { field: 'salaryMin', label: 'Minimum Salary' },
    { field: 'salaryMax', label: 'Maximum Salary' },
    { field: 'skills', label: 'Required Skills' },
    { field: 'maxEducation', label: 'Maximum Education' },
    { field: 'joiningDate', label: 'Joining Date' },
    { field: 'expiryDate', label: 'Expiry Date' },
    { field: 'jobType', label: 'Job Type' },
    { field: 'jobCategory', label: 'Job Category' },
    { field: 'jobIndustry', label: 'Job Industry' },
    { field: 'jobCurrency', label: 'Job Currency' },
  ];

  const missingFields = [];

  for (const { field, label } of requiredFields) {
    const value = job[field];
    
    // Check if field is missing, null, undefined, or empty
    if (value === null || value === undefined || value === '') {
      missingFields.push(label);
      continue;
    }
    
    // Special validation for skills (should be array with at least one item)
    if (field === 'skills') {
      if (!Array.isArray(value) || value.length === 0) {
        missingFields.push(label);
      }
    }
    
    // Special validation for salary
    if (field === 'salaryMin' || field === 'salaryMax') {
      if (typeof value !== 'number' || value <= 0) {
        missingFields.push(label);
      }
    }
  }

  // Additional business logic validations
  if (job.salaryMin && job.salaryMax && job.salaryMin > job.salaryMax) {
    missingFields.push('Valid Salary Range (Min should be less than Max)');
  }

  if (job.joiningDate && job.expiryDate && new Date(job.joiningDate) > new Date(job.expiryDate)) {
    missingFields.push('Valid Date Range (Joining date should be before expiry date)');
  }

  // Validate assessment requirement if hiring flow contains ASSESSMENT stage
  if (job.orgHiringFlowId && job.OrgHiringFlow) {
    const hiringFlowStages = job.OrgHiringFlow.hiringFlowStages || [];
    const hasAssessmentStage = hiringFlowStages.some(
      stage => stage.stageType === 'ASSESSMENT'
    );

    if (hasAssessmentStage && !job.assessmentId) {
      missingFields.push('Assessment (required because hiring flow contains ASSESSMENT stage)');
    }
  }

  return {
    isValid: missingFields.length === 0,
    missingFields,
  };
};

/**
 * Generate job slug from title
 * Used for SEO-friendly URLs
 * 
 * @param {string} title - Job title
 * @returns {string} URL-friendly slug
 */
export const generateJobSlug = (title) => {
  if (!title) return '';
  
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .substring(0, 100); // Limit length
};

/**
 * Calculate job completion percentage
 * Used to show progress in draft jobs
 * 
 * @param {Object} job - Job object
 * @returns {number} Completion percentage (0-100)
 */
export const calculateJobCompletionPercentage = (job) => {
  const allFields = [
    'title', 'description', 'location', 'salaryMin', 'salaryMax',
    'skills', 'maxEducation', 'joiningDate', 'expiryDate',
    'jobType', 'jobCategory', 'jobIndustry', 'totalOpening',
    'orgHiringFlowId', 'assessmentId', 'jobCurrency'
  ];

  let completedFields = 0;

  for (const field of allFields) {
    const value = job[field];
    
    if (value !== null && value !== undefined && value !== '') {
      // Special check for skills array
      if (field === 'skills' && Array.isArray(value) && value.length > 0) {
        completedFields++;
      } else if (field !== 'skills') {
        completedFields++;
      }
    }
  }

  return Math.round((completedFields / allFields.length) * 100);
};

/**
 * Format job data for response
 * Ensures consistent data formatting across all job endpoints
 * 
 * @param {Object} job - Raw job object from database
 * @returns {Object} Formatted job object
 */
export const formatJobResponse = (job) => {
  if (!job) return null;

  return {
    ...job,
    skills: Array.isArray(job.skills) ? job.skills : Array.isArray(job.skills?.skills) ? job.skills.skills : [],
    joiningDate: job.joiningDate?.toISOString()?.split('T')[0],
    expiryDate: job.expiryDate?.toISOString()?.split('T')[0],
    createdAt: job.createdAt?.toISOString(),
    updatedAt: job.updatedAt?.toISOString(),
    completionPercentage: job.stage === 'DRAFT' ? calculateJobCompletionPercentage(job) : 100,
  };
};

export default {
  generateJobUniqueId,
  generateJobEmail,
  validateJobForPublishing,
  generateJobSlug,
  calculateJobCompletionPercentage,
  formatJobResponse,
};
