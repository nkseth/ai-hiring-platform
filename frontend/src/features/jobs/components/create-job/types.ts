import * as z from 'zod';

export type HiringFlowStage = {
  id: number;
  stageName: string;
  stageType: string;
  stageOrder: number;
};

export type HiringFlow = {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  isDefault: boolean;
  hiringFlowStages: HiringFlowStage[];
};

export const formSchema = z
  .object({
    title: z.string().min(2, 'Job title must be at least 2 characters.'),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters.'),
    criticalInstructions: z.string().optional(),
    country: z.string().min(1, 'Country is required.'),
    state: z.string().min(1, 'State is required.'),
    city: z.string().optional(),
    salaryMin: z
      .number()
      .min(0, 'Minimum salary must be a positive number.')
      .optional(),
    salaryMax: z
      .number()
      .min(0, 'Maximum salary must be a positive number.')
      .optional(),
    skills: z
      .array(z.string())
      .min(1, 'At least one skill is required.')
      .default([]),
    maxEducation: z.string().min(1, 'Education level is required.'),
    jobLanguage: z.string().optional(),
    jobCurrency: z.string().optional(),
    joiningDate: z.date().optional(),
    expiryDate: z.date().optional(),
    totalOpening: z
      .number()
      .min(1, 'Total openings must be at least 1.')
      .optional(),
    jobType: z.string().min(1, 'Job type is required.'),
    jobCategory: z.string().min(1, 'Job category is required.'),
    jobIndustry: z.string().min(1, 'Job industry is required.'),
    hiringFlow: z.string().min(1, 'Hiring flow is required.'),
    orgHiringFlowId: z.number().min(1, 'Please select a hiring flow.'),
    assessmentId: z.number().optional(),
    assessmentRequired: z.boolean().optional(), // Hidden field to track if assessment is required
    questionnaireEnabled: z.boolean().optional(), // Track if questionnaire is enabled for the job
    // Auto-progression toggles for each stage
    sourcingAutoProgress: z.boolean().optional(),
    screeningAutoProgress: z.boolean().optional(),
    InterviewAutoProgress: z.boolean().optional(),
    assessmentAutoProgress: z.boolean().optional(),
    offerAutoProgress: z.boolean().optional(),
    hiringAutoProgress: z.boolean().optional(),
    // Auto-progression thresholds (only for certain stages)
    sourcingThreshold: z.number().min(0).max(100).optional(),
    screeningThreshold: z.number().min(0).max(100).optional(),
    assessmentThreshold: z.number().min(0).max(100).optional(),
    InterviewThreshold: z.number().min(0).max(100).optional()
  })
  .refine((data) => {
    // Validate salary comparison only if both are provided
    if (data.salaryMin && data.salaryMax) {
      return data.salaryMax > data.salaryMin;
    }
    return true;
  }, {
    message: 'Maximum salary must be greater than minimum salary.',
    path: ['salaryMax']
  })
  .superRefine((data, ctx) => {
    // Check assessment requirement only if assessment is truly required
    if (data.assessmentRequired && (!data.assessmentId || data.assessmentId === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Assessment selection is required for this hiring flow.',
        path: ['assessmentId']
      });
    }

    // Check autoprogression threshold requirements only when enabled
    const stageValidations = [
      { autoProgress: data.sourcingAutoProgress, threshold: data.sourcingThreshold, fieldName: 'sourcingThreshold', stageName: 'Sourcing' },
      { autoProgress: data.screeningAutoProgress, threshold: data.screeningThreshold, fieldName: 'screeningThreshold', stageName: 'Screening' },
      { autoProgress: data.assessmentAutoProgress, threshold: data.assessmentThreshold, fieldName: 'assessmentThreshold', stageName: 'Assessment' },
      { autoProgress: data.InterviewAutoProgress, threshold: data.InterviewThreshold, fieldName: 'InterviewThreshold', stageName: 'Interview' },
    ];

    stageValidations.forEach(({ autoProgress, threshold, fieldName, stageName }) => {
      if (autoProgress && (threshold === undefined || threshold === null)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${stageName} threshold is required when auto-progression is enabled.`,
          path: [fieldName]
        });
      }
    });
  });

export type FormData = z.infer<typeof formSchema>;

export type LocationFetchProps = {
  form: any;
  countryIso: string;
  setCountryIso: React.Dispatch<React.SetStateAction<string>>;
  stateCode: string;
  setStateCode: React.Dispatch<React.SetStateAction<string>>;
  isLoadingStateCode: boolean;
  setIsLoadingStateCode: React.Dispatch<React.SetStateAction<boolean>>;
  countriesFetched: boolean;
  setCountriesFetched: React.Dispatch<React.SetStateAction<boolean>>;
  countriesError: boolean;
  setCountriesError: React.Dispatch<React.SetStateAction<boolean>>;
};

export type StepProps = {
  form: any;
  control: any;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
} & Partial<LocationFetchProps>;

export interface LocationOption {
  id: number;
  name: string;
  iso2?: string;
}
