export const CANCELLATION_REASONS = [
  {
    value: "candidate_unavailable",
    label: "Candidate is no longer available",
    description: "The candidate is no longer available for the screening"
  },
  {
    value: "schedule_conflict",
    label: "Schedule conflict",
    description: "Unable to find a suitable time that works for both parties"
  },
  {
    value: "position_filled",
    label: "Position has been filled",
    description: "The position has already been filled by another candidate"
  },
  {
    value: "candidate_withdrew",
    label: "Candidate withdrew application",
    description: "The candidate has withdrawn their application"
  },
  {
    value: "requirements_changed",
    label: "Job requirements changed",
    description: "The job requirements have changed and no longer match"
  },
  {
    value: "budget_constraints",
    label: "Budget constraints",
    description: "Budget limitations have affected the hiring process"
  },
  {
    value: "technical_issues",
    label: "Technical issues",
    description: "Technical difficulties preventing the screening"
  },
  {
    value: "internal_decision",
    label: "Internal company decision",
    description: "Internal company decision to pause or cancel the process"
  },
  {
    value: "other",
    label: "Other reason",
    description: "Please provide a custom reason"
  }
] as const;

export type CancellationReasonValue = typeof CANCELLATION_REASONS[number]['value'];