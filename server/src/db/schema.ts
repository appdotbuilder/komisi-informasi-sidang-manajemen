
import { serial, text, pgTable, timestamp, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const disputeStatusEnum = pgEnum('dispute_status', ['registered', 'scheduled', 'in_progress', 'completed', 'cancelled']);
export const hearingStatusEnum = pgEnum('hearing_status', ['scheduled', 'in_progress', 'completed', 'postponed', 'cancelled']);
export const documentTypeEnum = pgEnum('document_type', ['application', 'evidence', 'response', 'decision', 'minutes', 'other']);
export const decisionStatusEnum = pgEnum('decision_status', ['draft', 'final', 'appealed']);
export const decisionTypeEnum = pgEnum('decision_type', ['granted', 'rejected', 'partially_granted']);

// Disputes table
export const disputesTable = pgTable('disputes', {
  id: serial('id').primaryKey(),
  case_number: text('case_number').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  applicant_name: text('applicant_name').notNull(),
  applicant_contact: text('applicant_contact').notNull(),
  respondent_name: text('respondent_name').notNull(),
  respondent_contact: text('respondent_contact'),
  status: disputeStatusEnum('status').notNull().default('registered'),
  registered_date: timestamp('registered_date').defaultNow().notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Hearings table
export const hearingsTable = pgTable('hearings', {
  id: serial('id').primaryKey(),
  dispute_id: integer('dispute_id').notNull().references(() => disputesTable.id),
  hearing_date: timestamp('hearing_date').notNull(),
  location: text('location').notNull(),
  agenda: text('agenda').notNull(),
  status: hearingStatusEnum('status').notNull().default('scheduled'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Documents table
export const documentsTable = pgTable('documents', {
  id: serial('id').primaryKey(),
  dispute_id: integer('dispute_id').notNull().references(() => disputesTable.id),
  hearing_id: integer('hearing_id').references(() => hearingsTable.id),
  title: text('title').notNull(),
  description: text('description'),
  file_path: text('file_path').notNull(),
  file_name: text('file_name').notNull(),
  file_size: integer('file_size').notNull(),
  document_type: documentTypeEnum('document_type').notNull(),
  uploaded_by: text('uploaded_by').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Minutes table
export const minutesTable = pgTable('minutes', {
  id: serial('id').primaryKey(),
  hearing_id: integer('hearing_id').notNull().references(() => hearingsTable.id),
  content: text('content').notNull(),
  attendees: text('attendees').notNull(),
  key_points: text('key_points'),
  created_by: text('created_by').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Decisions table
export const decisionsTable = pgTable('decisions', {
  id: serial('id').primaryKey(),
  dispute_id: integer('dispute_id').notNull().references(() => disputesTable.id),
  decision_number: text('decision_number').notNull().unique(),
  decision_type: decisionTypeEnum('decision_type').notNull(),
  decision_content: text('decision_content').notNull(),
  reasoning: text('reasoning').notNull(),
  status: decisionStatusEnum('status').notNull().default('draft'),
  decided_by: text('decided_by').notNull(),
  decision_date: timestamp('decision_date').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const disputesRelations = relations(disputesTable, ({ many }) => ({
  hearings: many(hearingsTable),
  documents: many(documentsTable),
  decisions: many(decisionsTable),
}));

export const hearingsRelations = relations(hearingsTable, ({ one, many }) => ({
  dispute: one(disputesTable, {
    fields: [hearingsTable.dispute_id],
    references: [disputesTable.id],
  }),
  documents: many(documentsTable),
  minutes: many(minutesTable),
}));

export const documentsRelations = relations(documentsTable, ({ one }) => ({
  dispute: one(disputesTable, {
    fields: [documentsTable.dispute_id],
    references: [disputesTable.id],
  }),
  hearing: one(hearingsTable, {
    fields: [documentsTable.hearing_id],
    references: [hearingsTable.id],
  }),
}));

export const minutesRelations = relations(minutesTable, ({ one }) => ({
  hearing: one(hearingsTable, {
    fields: [minutesTable.hearing_id],
    references: [hearingsTable.id],
  }),
}));

export const decisionsRelations = relations(decisionsTable, ({ one }) => ({
  dispute: one(disputesTable, {
    fields: [decisionsTable.dispute_id],
    references: [disputesTable.id],
  }),
}));

// Export all tables for proper query building
export const tables = {
  disputes: disputesTable,
  hearings: hearingsTable,
  documents: documentsTable,
  minutes: minutesTable,
  decisions: decisionsTable,
};
