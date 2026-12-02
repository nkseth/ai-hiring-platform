import {
  createSearchParamsCache,
  createSerializer,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  parseAsBoolean
} from 'nuqs/server';

// Base search parameters
export const searchParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  name: parseAsString,
  gender: parseAsString,
  category: parseAsString,
  status: parseAsStringEnum(['PENDING', 'APPROVED', 'REJECTED']).withDefault(
    'PENDING'
  ),
  search: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString,
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

export const candidatesParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  search: parseAsString,
  stageStatus: parseAsString,
  riskStatus: parseAsString,
  hiringStage: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  appliedDate: parseAsString
};

// Admin settings
// Job Categories specific parameters
export const jobCategoriesParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  search: parseAsString,
  name: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('name'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

// Job Industries specific parameters
export const jobIndustriesParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  search: parseAsString,
  name: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('name'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

// Max Educations specific parameters
export const maxEducationsParams = {
  search: parseAsString,
  name: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('name'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

// Job Types specific parameters
export const jobTypesParams = {
  search: parseAsString,
  name: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('name'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

// Job Titles specific parameters
export const jobTitlesParams = {
  search: parseAsString,
  name: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('name'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

// Languages specific parameters
export const languagesParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  countryCode: parseAsString,
  country: parseAsString,
  languageName: parseAsString,
  isNative: parseAsBoolean,
  isPrimary: parseAsBoolean,
  isActive: parseAsBoolean,
  priority: parseAsInteger,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

// Agent Phone specific parameters
export const agentPhoneParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  provider: parseAsString,
  timezone: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

// Organization Types specific parameters
export const organizationTypesParams = {
  search: parseAsString,
  name: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('name'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

// Currency Rates specific parameters
export const currencyRatesParams = {
  search: parseAsString,
  currency: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('currency'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('asc')
};

export const couponsParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  uniqueId: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const billingsParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  search: parseAsString,
  isActive: parseAsBoolean,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const templatesParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

// Email Templates Params
export const emailTemplatesParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  category: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

// Create caches for each parameter set
export const searchParamsCache = createSearchParamsCache(searchParams);
export const jobCategoriesCache = createSearchParamsCache(jobCategoriesParams);
export const jobIndustriesCache = createSearchParamsCache(jobIndustriesParams);
export const maxEducationsCache = createSearchParamsCache(maxEducationsParams);
export const jobTypesCache = createSearchParamsCache(jobTypesParams);
export const jobTitlesCache = createSearchParamsCache(jobTitlesParams);
export const languagesCache = createSearchParamsCache(languagesParams);
export const agentPhoneCache = createSearchParamsCache(agentPhoneParams);
export const organizationTypesCache = createSearchParamsCache(
  organizationTypesParams
);
export const currencyRatesCache = createSearchParamsCache(currencyRatesParams);
export const couponsCache = createSearchParamsCache(couponsParams);
export const billingsCache = createSearchParamsCache(billingsParams);
export const candidatesCache = createSearchParamsCache(candidatesParams);
export const templatesCache = createSearchParamsCache(templatesParams);
export const emailTemplatesCache = createSearchParamsCache(emailTemplatesParams);

// Create serializers for each parameter set
export const serialize = createSerializer(searchParams);
export const jobCategoriesSerialize = createSerializer(jobCategoriesParams);
export const jobIndustriesSerialize = createSerializer(jobIndustriesParams);
export const maxEducationsSerialize = createSerializer(maxEducationsParams);
export const jobTypesSerialize = createSerializer(jobTypesParams);
export const jobTitlesSerialize = createSerializer(jobTitlesParams);
export const languagesSerialize = createSerializer(languagesParams);
export const agentPhoneSerialize = createSerializer(agentPhoneParams);
export const organizationTypesSerialize = createSerializer(
  organizationTypesParams
);
export const currencyRatesSerialize = createSerializer(currencyRatesParams);
export const couponsSerialize = createSerializer(couponsParams);
export const billingsSerialize = createSerializer(billingsParams);
export const candidatesSerialize = createSerializer(candidatesParams);
export const templatesSerialize = createSerializer(templatesParams);
export const emailTemplatesSerialize = createSerializer(emailTemplatesParams);

// Admin Params
export const adminOrganizationsParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  industry: parseAsString,
  category: parseAsString,
  country: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};
export const adminOrganizationsCache = createSearchParamsCache(
  adminOrganizationsParams
);
export const adminOrganizationsSerialize = createSerializer(
  adminOrganizationsParams
);

// org Params
export const organizationsParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  industry: parseAsString,
  category: parseAsString,
  country: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};
export const organizationsCache = createSearchParamsCache(organizationsParams);
export const organizationsSerialize = createSerializer(organizationsParams);

//Jobs Params
export const jobsParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  orgHiringFlowId: parseAsString,
  location: parseAsString,
  jobType: parseAsString,
  jobCategory: parseAsString,
  expiryDate: parseAsString
};

export const jobsCache = createSearchParamsCache(jobsParams);
export const jobsSerialize = createSerializer(jobsParams);

// Job Requests Params
export const jobRequestsParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  location: parseAsString,
  jobType: parseAsString,
  jobCategory: parseAsString
};

export const jobRequestsCache = createSearchParamsCache(jobRequestsParams);
export const jobRequestsSerialize = createSerializer(jobRequestsParams);

export const MembersParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  permission: parseAsBoolean.withDefault(true),
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  role: parseAsStringEnum(['member', 'maintainer', 'creator']),
  createdAt: parseAsString
};

export const MembersCache = createSearchParamsCache(MembersParams);
export const MembersSerialize = createSerializer(MembersParams);

//Invites Params
export const InviteParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  createdAt: parseAsString
};

export const InviteCache = createSearchParamsCache(InviteParams);
export const InviteSerialize = createSerializer(InviteParams);

export const AdminUsersParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  role: parseAsStringEnum(['USER', 'ADMIN']),
  accountStatus: parseAsBoolean,
  emailVerified: parseAsBoolean,
  mobileVerified: parseAsBoolean,
  claimed: parseAsBoolean,
  createdAt: parseAsString,
  title: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const AdminUsersCache = createSearchParamsCache(AdminUsersParams);
export const AdminUsersSerialize = createSerializer(AdminUsersParams);

export const hiringFlowParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const hiringFlowCache = createSearchParamsCache(hiringFlowParams);
export const hiringFlowSerialize = createSerializer(hiringFlowParams);

export const VerificationRequestParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  category: parseAsString,
  industry: parseAsString,
  countryCode: parseAsString,
  sortBy: parseAsString,
  sortOrder: parseAsString
};

export const VerificationRequestCache = createSearchParamsCache(
  VerificationRequestParams
);
export const VerificationRequestSerialize = createSerializer(
  VerificationRequestParams
);

export const RequiredDocumentsParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(50),
  search: parseAsString,
  country: parseAsString,
  isActive: parseAsString,
  sortBy: parseAsString,
  sortOrder: parseAsString
};
export const RequiredDocumentsCache = createSearchParamsCache(
  RequiredDocumentsParams
);
export const RequiredDocumentsSerialize = createSerializer(
  RequiredDocumentsParams
);

export const AssessmentParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  assessment_type: parseAsInteger,
  assessment_status: parseAsInteger,
  is_active: parseAsBoolean,
  is_proctored: parseAsBoolean,
  show_result: parseAsBoolean,
  assessment_start_time: parseAsString,
  ordering: parseAsString,
  status: parseAsString,
  sortBy: parseAsString,
  sortOrder: parseAsString
};
export const AssessmentCache = createSearchParamsCache(AssessmentParams);
export const AssessmentSerialize = createSerializer(AssessmentParams);

export const AssessmentCandidateParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  sortBy: parseAsString,
  sortOrder: parseAsString
};
export const AssessmentCandidateCache = createSearchParamsCache(
  AssessmentCandidateParams
);
export const AssessmentCandidateSerialize = createSerializer(
  AssessmentCandidateParams
);

export const AssessmentQuestionParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  difficulty: parseAsString,
  type: parseAsString,
  category: parseAsString,
  visibility: parseAsString,
  sortBy: parseAsString,
  sortOrder: parseAsString,
  tab: parseAsString.withDefault('selected-questions')
};

export const AssessmentQuestionCache = createSearchParamsCache(
  AssessmentQuestionParams
);
export const AssessmentQuestionSerialize = createSerializer(
  AssessmentQuestionParams
);

export const AllQuestionParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  level: parseAsString,
  question_type: parseAsString,
  category: parseAsString,
  is_public: parseAsString,
  use_count: parseAsString,
  assessment_id: parseAsString,
  sortBy: parseAsString,
  sortOrder: parseAsString
};

export const AllQuestionCache = createSearchParamsCache(AllQuestionParams);
export const AllQuestionSerialize = createSerializer(AllQuestionParams);

export const publicJobsParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  orgHiringFlowId: parseAsString,
  location: parseAsString,
  jobType: parseAsString,
  jobCategory: parseAsString,
  expiryDate: parseAsString,
};

export const publicJobsCache = createSearchParamsCache(publicJobsParams);
export const publicJobsSerialize = createSerializer(publicJobsParams);

export const interviewParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  jobId: parseAsString,
  interviewType: parseAsString,
  scheduledDateTime: parseAsString,
};

export const interviewCache = createSearchParamsCache(interviewParams);
export const interviewSerialize = createSerializer(interviewParams);

export const ScreeningParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
  jobId: parseAsString,
  scheduledDateTimeFrom: parseAsString,
  scheduledDateTimeTo: parseAsString,
  countryCode: parseAsString,
  country: parseAsString,
  status: parseAsString,
  type: parseAsString,
};

export const ScreeningCache = createSearchParamsCache(ScreeningParams);
export const ScreeningSerialize = createSerializer(ScreeningParams);

export const questionnaireParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  category: parseAsString,
  isActive: parseAsBoolean,
  questionType: parseAsString,
  showOnlyLinked: parseAsBoolean,
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc'),
};

export const questionnaireCache = createSearchParamsCache(questionnaireParams);
export const questionnaireSerialize = createSerializer(questionnaireParams);

// Bulk Actions Params
export const bulkActionsParams = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  search: parseAsString,
  status: parseAsStringEnum([
    'PENDING',
    'QUEUED',
    'IN_PROGRESS',
    'COMPLETED',
    'FAILED',
    'CANCELLED'
  ]),
  actionType: parseAsStringEnum([
    'ADVANCE_STAGE',
    'SEND_NOTIFICATION',
    'SCHEDULE_SCREENING_CALL',
    'CANCEL_SCREENING_CALL',
    'RESCHEDULE_SCREENING_CALL',
    'SCHEDULE_INTERVIEW',
    'ADD_TO_ASSESSMENT',
    'EXPORT_DATA',
    'ARCHIVE_CANDIDATES'
  ]),
  sortBy: parseAsString.withDefault('createdAt'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const bulkActionsCache = createSearchParamsCache(bulkActionsParams);
export const bulkActionsSerialize = createSerializer(bulkActionsParams);

// Roles Params
export const rolesParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  sortBy: parseAsStringEnum(['id', 'createdAt', 'updatedAt', 'name']),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const rolesCache = createSearchParamsCache(rolesParams);
export const rolesSerialize = createSerializer(rolesParams);

// Admin Global Roles Params (same shape as org roles)
export const adminRolesParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString,
  sortBy: parseAsStringEnum(['id', 'createdAt', 'updatedAt', 'name']),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const adminRolesCache = createSearchParamsCache(adminRolesParams);
export const adminRolesSerialize = createSerializer(adminRolesParams);

// Organization Health Params
export const organizationHealthParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(20),
  search: parseAsString,
  sortBy: parseAsString.withDefault('lastActivity'),
  sortOrder: parseAsStringEnum(['asc', 'desc']).withDefault('desc')
};

export const organizationHealthCache = createSearchParamsCache(
  organizationHealthParams
);
export const organizationHealthSerialize = createSerializer(
  organizationHealthParams
);
