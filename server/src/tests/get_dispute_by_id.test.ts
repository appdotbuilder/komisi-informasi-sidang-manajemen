
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type CreateDisputeInput } from '../schema';
import { getDisputeById } from '../handlers/get_dispute_by_id';

// Test input for creating disputes
const testDisputeInput: CreateDisputeInput = {
  title: 'Test Dispute Case',
  description: 'A test dispute for unit testing',
  applicant_name: 'John Doe',
  applicant_contact: 'john.doe@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane.smith@example.com'
};

describe('getDisputeById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return dispute when found', async () => {
    // Create a test dispute
    const insertResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        title: testDisputeInput.title,
        description: testDisputeInput.description,
        applicant_name: testDisputeInput.applicant_name,
        applicant_contact: testDisputeInput.applicant_contact,
        respondent_name: testDisputeInput.respondent_name,
        respondent_contact: testDisputeInput.respondent_contact
      })
      .returning()
      .execute();

    const createdDispute = insertResult[0];

    // Test the handler
    const result = await getDisputeById(createdDispute.id);

    expect(result).not.toBeNull();
    expect(result!.id).toBe(createdDispute.id);
    expect(result!.case_number).toBe('CASE-001');
    expect(result!.title).toBe('Test Dispute Case');
    expect(result!.description).toBe(testDisputeInput.description);
    expect(result!.applicant_name).toBe('John Doe');
    expect(result!.applicant_contact).toBe('john.doe@example.com');
    expect(result!.respondent_name).toBe('Jane Smith');
    expect(result!.respondent_contact).toBe('jane.smith@example.com');
    expect(result!.status).toBe('registered');
    expect(result!.registered_date).toBeInstanceOf(Date);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when dispute not found', async () => {
    const result = await getDisputeById(999);
    expect(result).toBeNull();
  });

  it('should handle dispute with null respondent_contact', async () => {
    // Create a test dispute with null respondent_contact
    const insertResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-002',
        title: 'Test Case No Contact',
        description: 'Test dispute with no respondent contact',
        applicant_name: 'Alice Johnson',
        applicant_contact: 'alice@example.com',
        respondent_name: 'Bob Wilson',
        respondent_contact: null
      })
      .returning()
      .execute();

    const createdDispute = insertResult[0];

    const result = await getDisputeById(createdDispute.id);

    expect(result).not.toBeNull();
    expect(result!.id).toBe(createdDispute.id);
    expect(result!.respondent_contact).toBeNull();
    expect(result!.applicant_name).toBe('Alice Johnson');
    expect(result!.respondent_name).toBe('Bob Wilson');
  });

  it('should return dispute with correct enum values', async () => {
    // Create dispute with specific status
    const insertResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-003',
        title: 'Scheduled Dispute',
        description: 'A dispute that has been scheduled',
        applicant_name: 'Test Applicant',
        applicant_contact: 'test@example.com',
        respondent_name: 'Test Respondent',
        respondent_contact: 'respondent@example.com',
        status: 'scheduled'
      })
      .returning()
      .execute();

    const createdDispute = insertResult[0];

    const result = await getDisputeById(createdDispute.id);

    expect(result).not.toBeNull();
    expect(result!.status).toBe('scheduled');
    expect(result!.case_number).toBe('CASE-003');
  });
});
