
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, hearingsTable, documentsTable } from '../db/schema';
import { type CreateDocumentInput, type CreateDisputeInput, type CreateHearingInput } from '../schema';
import { createDocument } from '../handlers/create_document';
import { eq } from 'drizzle-orm';

// Test data
const testDispute: CreateDisputeInput = {
  title: 'Test Dispute',
  description: 'A test dispute for document creation',
  applicant_name: 'John Doe',
  applicant_contact: 'john@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane@example.com'
};

const testDocument: CreateDocumentInput = {
  dispute_id: 1, // Will be set dynamically
  hearing_id: null,
  title: 'Test Document',
  description: 'A test document for testing',
  file_path: '/uploads/test-document.pdf',
  file_name: 'test-document.pdf',
  file_size: 1024,
  document_type: 'evidence',
  uploaded_by: 'test-user'
};

describe('createDocument', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a document without hearing', async () => {
    // Create prerequisite dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    const documentInput = {
      ...testDocument,
      dispute_id: disputeResult[0].id
    };

    const result = await createDocument(documentInput);

    // Basic field validation
    expect(result.title).toEqual('Test Document');
    expect(result.description).toEqual(testDocument.description);
    expect(result.file_path).toEqual('/uploads/test-document.pdf');
    expect(result.file_name).toEqual('test-document.pdf');
    expect(result.file_size).toEqual(1024);
    expect(result.document_type).toEqual('evidence');
    expect(result.uploaded_by).toEqual('test-user');
    expect(result.dispute_id).toEqual(disputeResult[0].id);
    expect(result.hearing_id).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a document with hearing', async () => {
    // Create prerequisite dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-002',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    // Create prerequisite hearing
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: new Date('2024-02-01T10:00:00Z'),
        location: 'Courtroom A',
        agenda: 'Initial hearing'
      })
      .returning()
      .execute();

    const documentInput = {
      ...testDocument,
      dispute_id: disputeResult[0].id,
      hearing_id: hearingResult[0].id
    };

    const result = await createDocument(documentInput);

    expect(result.dispute_id).toEqual(disputeResult[0].id);
    expect(result.hearing_id).toEqual(hearingResult[0].id);
    expect(result.title).toEqual('Test Document');
  });

  it('should save document to database', async () => {
    // Create prerequisite dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-003',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    const documentInput = {
      ...testDocument,
      dispute_id: disputeResult[0].id
    };

    const result = await createDocument(documentInput);

    // Query database to verify document was saved
    const documents = await db.select()
      .from(documentsTable)
      .where(eq(documentsTable.id, result.id))
      .execute();

    expect(documents).toHaveLength(1);
    expect(documents[0].title).toEqual('Test Document');
    expect(documents[0].file_path).toEqual('/uploads/test-document.pdf');
    expect(documents[0].file_size).toEqual(1024);
    expect(documents[0].document_type).toEqual('evidence');
    expect(documents[0].dispute_id).toEqual(disputeResult[0].id);
    expect(documents[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when dispute does not exist', async () => {
    const documentInput = {
      ...testDocument,
      dispute_id: 999 // Non-existent dispute ID
    };

    await expect(createDocument(documentInput)).rejects.toThrow(/dispute with id 999 not found/i);
  });

  it('should throw error when hearing does not exist', async () => {
    // Create prerequisite dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-004',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    const documentInput = {
      ...testDocument,
      dispute_id: disputeResult[0].id,
      hearing_id: 999 // Non-existent hearing ID
    };

    await expect(createDocument(documentInput)).rejects.toThrow(/hearing with id 999 not found/i);
  });

  it('should throw error when hearing does not belong to dispute', async () => {
    // Create first dispute
    const dispute1Result = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-005',
        title: 'First Dispute',
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    // Create second dispute
    const dispute2Result = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-006',
        title: 'Second Dispute',
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    // Create hearing for first dispute
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: dispute1Result[0].id,
        hearing_date: new Date('2024-02-01T10:00:00Z'),
        location: 'Courtroom A',
        agenda: 'Initial hearing'
      })
      .returning()
      .execute();

    // Try to create document for second dispute but with hearing from first dispute
    const documentInput = {
      ...testDocument,
      dispute_id: dispute2Result[0].id,
      hearing_id: hearingResult[0].id
    };

    await expect(createDocument(documentInput)).rejects.toThrow(/hearing .* does not belong to dispute/i);
  });
});
