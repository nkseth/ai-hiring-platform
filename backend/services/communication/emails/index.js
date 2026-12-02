// Main email services index
export * from './triggers/index.js';

// Direct access to individual trigger modules
export * as OrgVerificationSuccess from './triggers/orgVerificationSuccess.js';
export * as PostOrgCreation from './triggers/postOrgCreation.js';
export * as JobClosure from './triggers/jobClosure.js';
export * as JobDeletion from './triggers/jobDeletion.js';
