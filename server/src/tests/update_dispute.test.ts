
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type CreateDisputeInput, type UpdateDisputeInput } from '../schema';
import { updateDispute } from '../handlers/update_dispute';
import { eq } from 'drizzle-orm';

// Test input for creating a dispute
const createDisputeInput: CreateDisputeInput = {
  title: 'Original Title',
  description: 'Original Description',
  applicant_name: 'Original Applicant',
  applicant_contact: 'original@example.com',
  respondent_name: 'Original Respondent',
  respondent_contact: 'respondent@example.com'
};

// Helper function to create a dispute for testing
const createTestDispute = async () => {
  const result = await db.insert(disputesTable)
    .values({
      case_number: 'TEST-2024-001',
      title: createDisputeInput.title,
      description: createDisputeInput.description,
      applicant_name: createDisputeInput.applicant_name,
      applicant_contact: createDisputeInput.applicant_contact,
      respondent_name: createDisputeInput.respondent_name,
      respondent_contact: createDisputeInput.respondent_contact
    })
    .returning()
    .execute();
  
  return result[0];
};

describe('updateDispute', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a dispute with all fields', async () => {
    // Create a test dispute
    const createdDispute = await createTestDispute();
    
    const updateInput: UpdateDisputeInput = {
      id: createdDispute.id,
      title: 'Updated Title',
      description: 'Updated Description',
      applicant_name: 'Updated Applicant',
      applicant_contact: 'updated@example.com',
      respondent_name: 'Updated Respondent',
      respondent_contact: 'updated-respondent@example.com',
      status: 'in_progress'
    };

    const result = await updateDispute(updateInput);

    // Check returned values
    expect(result.id).toEqual(createdDispute.id);
    expect(result.title).toEqual('Updated Title');
    expect(result.description).toEqual('Updated Description');
    expect(result.applicant_name).toEqual('Updated Applicant');
    expect(result.applicant_contact).toEqual('updated@example.com');
    expect(result.respondent_name).toEqual('Updated Respondent');
    expect(result.respondent_contact).toEqual('updated-respondent@example.com');
    expect(result.status).toEqual('in_progress');
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(createdDispute.updated_at.getTime());
  });

  it('should update only specified fields', async () => {
    // Create a test dispute
    const createdDispute = await createTestDispute();
    
    const updateInput: UpdateDisputeInput = {
      id: createdDispute.id,
      title: 'Only Title Updated',
      status: 'scheduled'
    };

    const result = await updateDispute(updateInput);

    // Check that only specified fields were updated
    expect(result.title).toEqual('Only Title Updated');
    expect(result.status).toEqual('scheduled');
    expect(result.description).toEqual(createdDispute.description); // Unchanged
    expect(result.applicant_name).toEqual(createdDispute.applicant_name); // Unchanged
    expect(result.updated_at.getTime()).toBeGreaterThan(createdDispute.updated_at.getTime());
  });

  it('should update respondent_contact to null', async () => {
    // Create a test dispute
    const createdDispute = await createTestDispute();
    
    const updateInput: UpdateDisputeInput = {
      id: createdDispute.id,
      respondent_contact: null
    };

    const result = await updateDispute(updateInput);

    expect(result.respondent_contact).toBeNull();
    expect(result.updated_at.getTime()).toBeGreaterThan(createdDispute.updated_at.getTime());
  });

  it('should save updated dispute to database', async () => {
    // Create a test dispute
    const createdDispute = await createTestDispute();
    
    const updateInput: UpdateDisputeInput = {
      id: createdDispute.id,
      title: 'Database Test Title',
      status: 'completed'
    };

    await updateDispute(updateInput);

    // Query database to verify update
    const disputes = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, createdDispute.id))
      .execute();

    expect(disputes).toHaveLength(1);
    expect(disputes[0].title).toEqual('Database Test Title');
    expect(disputes[0].status).toEqual('completed');
    expect(disputes[0].updated_at.getTime()).toBeGreaterThan(createdDispute.updated_at.getTime());
  });

  it('should throw error for non-existent dispute', async () => {
    const updateInput: UpdateDisputeInput = {
      id: 999999, // Non-existent ID
      title: 'This should fail'
    };

    expect(updateDispute(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should always update the updated_at timestamp', async () => {
    // Create a test dispute
    const createdDispute = await createTestDispute();
    
    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const updateInput: UpdateDisputeInput = {
      id: createdDispute.id,
      title: createdDispute.title // Same value, but should still update timestamp
    };

    const result = await updateDispute(updateInput);

    expect(result.updated_at.getTime()).toBeGreaterThan(createdDispute.updated_at.getTime());
  });
});
