
import { z } from 'zod';

// Enums for various status and types
export const disputeStatusSchema = z.enum(['registered', 'scheduled', 'in_progress', 'completed', 'cancelled']);
export const hearingStatusSchema = z.enum(['scheduled', 'in_progress', 'completed', 'postponed', 'cancelled']);
export const documentTypeSchema = z.enum(['application', 'evidence', 'response', 'decision', 'minutes', 'other']);
export const decisionStatusSchema = z.enum(['draft', 'final', 'appealed']);
export const decisionTypeSchema = z.enum(['granted', 'rejected', 'partially_granted']);

export type DisputeStatus = z.infer<typeof disputeStatusSchema>;
export type HearingStatus = z.infer<typeof hearingStatusSchema>;
export type DocumentType = z.infer<typeof documentTypeSchema>;
export type DecisionStatus = z.infer<typeof decisionStatusSchema>;
export type DecisionType = z.infer<typeof decisionTypeSchema>;

// Dispute schema
export const disputeSchema = z.object({
  id: z.number(),
  case_number: z.string(),
  title: z.string(),
  description: z.string(),
  applicant_name: z.string(),
  applicant_contact: z.string(),
  respondent_name: z.string(),
  respondent_contact: z.string().nullable(),
  status: disputeStatusSchema,
  registered_date: z.coerce.date(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Dispute = z.infer<typeof disputeSchema>;

// Hearing schema
export const hearingSchema = z.object({
  id: z.number(),
  dispute_id: z.number(),
  hearing_date: z.coerce.date(),
  location: z.string(),
  agenda: z.string(),
  status: hearingStatusSchema,
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Hearing = z.infer<typeof hearingSchema>;

// Document schema
export const documentSchema = z.object({
  id: z.number(),
  dispute_id: z.number(),
  hearing_id: z.number().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  file_path: z.string(),
  file_name: z.string(),
  file_size: z.number(),
  document_type: documentTypeSchema,
  uploaded_by: z.string(),
  created_at: z.coerce.date()
});

export type Document = z.infer<typeof documentSchema>;

// Minutes schema
export const minutesSchema = z.object({
  id: z.number(),
  hearing_id: z.number(),
  content: z.string(),
  attendees: z.string(),
  key_points: z.string().nullable(),
  created_by: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Minutes = z.infer<typeof minutesSchema>;

// Decision schema
export const decisionSchema = z.object({
  id: z.number(),
  dispute_id: z.number(),
  decision_number: z.string(),
  decision_type: decisionTypeSchema,
  decision_content: z.string(),
  reasoning: z.string(),
  status: decisionStatusSchema,
  decided_by: z.string(),
  decision_date: z.coerce.date(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Decision = z.infer<typeof decisionSchema>;

// Input schemas for creating entities
export const createDisputeInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  applicant_name: z.string().min(1),
  applicant_contact: z.string().min(1),
  respondent_name: z.string().min(1),
  respondent_contact: z.string().nullable()
});

export type CreateDisputeInput = z.infer<typeof createDisputeInputSchema>;

export const createHearingInputSchema = z.object({
  dispute_id: z.number(),
  hearing_date: z.coerce.date(),
  location: z.string().min(1),
  agenda: z.string().min(1)
});

export type CreateHearingInput = z.infer<typeof createHearingInputSchema>;

export const createDocumentInputSchema = z.object({
  dispute_id: z.number(),
  hearing_id: z.number().nullable(),
  title: z.string().min(1),
  description: z.string().nullable(),
  file_path: z.string().min(1),
  file_name: z.string().min(1),
  file_size: z.number().positive(),
  document_type: documentTypeSchema,
  uploaded_by: z.string().min(1)
});

export type CreateDocumentInput = z.infer<typeof createDocumentInputSchema>;

export const createMinutesInputSchema = z.object({
  hearing_id: z.number(),
  content: z.string().min(1),
  attendees: z.string().min(1),
  key_points: z.string().nullable(),
  created_by: z.string().min(1)
});

export type CreateMinutesInput = z.infer<typeof createMinutesInputSchema>;

export const createDecisionInputSchema = z.object({
  dispute_id: z.number(),
  decision_type: decisionTypeSchema,
  decision_content: z.string().min(1),
  reasoning: z.string().min(1),
  decided_by: z.string().min(1),
  decision_date: z.coerce.date()
});

export type CreateDecisionInput = z.infer<typeof createDecisionInputSchema>;

// Update schemas
export const updateDisputeInputSchema = z.object({
  id: z.number(),
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  applicant_name: z.string().min(1).optional(),
  applicant_contact: z.string().min(1).optional(),
  respondent_name: z.string().min(1).optional(),
  respondent_contact: z.string().nullable().optional(),
  status: disputeStatusSchema.optional()
});

export type UpdateDisputeInput = z.infer<typeof updateDisputeInputSchema>;

export const updateHearingInputSchema = z.object({
  id: z.number(),
  hearing_date: z.coerce.date().optional(),
  location: z.string().min(1).optional(),
  agenda: z.string().min(1).optional(),
  status: hearingStatusSchema.optional(),
  notes: z.string().nullable().optional()
});

export type UpdateHearingInput = z.infer<typeof updateHearingInputSchema>;

export const updateDecisionInputSchema = z.object({
  id: z.number(),
  decision_type: decisionTypeSchema.optional(),
  decision_content: z.string().min(1).optional(),
  reasoning: z.string().min(1).optional(),
  status: decisionStatusSchema.optional(),
  decided_by: z.string().min(1).optional(),
  decision_date: z.coerce.date().optional()
});

export type UpdateDecisionInput = z.infer<typeof updateDecisionInputSchema>;
