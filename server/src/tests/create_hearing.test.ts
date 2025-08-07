
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { hearingsTable, disputesTable } from '../db/schema';
import { type CreateHearingInput, type CreateDisputeInput } from '../schema';
import { createHearing } from '../handlers/create_hearing';
import { eq } from 'drizzle-orm';

// Helper to create a test dispute
const createTestDispute = async (): Promise<number> => {
  const testDispute: CreateDisputeInput = {
    title: 'Test Dispute',
    description: 'A dispute for testing hearings',
    applicant_name: 'John Doe',
    applicant_contact: 'john@example.com',
    respondent_name: 'Jane Smith',
    respondent_contact: 'jane@example.com'
  };

  const result = await db.insert(disputesTable)
    .values({
      case_number: `CASE-${Date.now()}`, // Unique case number
      ...testDispute
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('createHearing', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a hearing', async () => {
    const disputeId = await createTestDispute();
    
    const testInput: CreateHearingInput = {
      dispute_id: disputeId,
      hearing_date: new Date('2024-06-15T10:00:00Z'),
      location: 'Court Room A',
      agenda: 'Initial hearing for dispute resolution'
    };

    const result = await createHearing(testInput);

    // Basic field validation
    expect(result.dispute_id).toEqual(disputeId);
    expect(result.hearing_date).toEqual(testInput.hearing_date);
    expect(result.location).toEqual('Court Room A');
    expect(result.agenda).toEqual(testInput.agenda);
    expect(result.status).toEqual('scheduled');
    expect(result.notes).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save hearing to database', async () => {
    const disputeId = await createTestDispute();
    
    const testInput: CreateHearingInput = {
      dispute_id: disputeId,
      hearing_date: new Date('2024-06-15T10:00:00Z'),
      location: 'Court Room A',
      agenda: 'Initial hearing for dispute resolution'
    };

    const result = await createHearing(testInput);

    // Query database to verify hearing was saved
    const hearings = await db.select()
      .from(hearingsTable)
      .where(eq(hearingsTable.id, result.id))
      .execute();

    expect(hearings).toHaveLength(1);
    expect(hearings[0].dispute_id).toEqual(disputeId);
    expect(hearings[0].location).toEqual('Court Room A');
    expect(hearings[0].agenda).toEqual(testInput.agenda);
    expect(hearings[0].status).toEqual('scheduled');
    expect(hearings[0].created_at).toBeInstanceOf(Date);
  });

  it('should update dispute status to scheduled for registered disputes', async () => {
    const disputeId = await createTestDispute();
    
    const testInput: CreateHearingInput = {
      dispute_id: disputeId,
      hearing_date: new Date('2024-06-15T10:00:00Z'),
      location: 'Court Room A',
      agenda: 'Initial hearing for dispute resolution'
    };

    await createHearing(testInput);

    // Check that dispute status was updated
    const updatedDispute = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, disputeId))
      .execute();

    expect(updatedDispute[0].status).toEqual('scheduled');
    expect(updatedDispute[0].updated_at).toBeInstanceOf(Date);
  });

  it('should not change dispute status if already in progress', async () => {
    const disputeId = await createTestDispute();
    
    // Set dispute status to 'in_progress'
    await db.update(disputesTable)
      .set({ status: 'in_progress' })
      .where(eq(disputesTable.id, disputeId))
      .execute();
    
    const testInput: CreateHearingInput = {
      dispute_id: disputeId,
      hearing_date: new Date('2024-06-15T10:00:00Z'),
      location: 'Court Room A',
      agenda: 'Follow-up hearing'
    };

    await createHearing(testInput);

    // Check that dispute status remained unchanged
    const updatedDispute = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, disputeId))
      .execute();

    expect(updatedDispute[0].status).toEqual('in_progress');
  });

  it('should throw error for non-existent dispute', async () => {
    const testInput: CreateHearingInput = {
      dispute_id: 999999, // Non-existent dispute ID
      hearing_date: new Date('2024-06-15T10:00:00Z'),
      location: 'Court Room A',
      agenda: 'Initial hearing for dispute resolution'
    };

    await expect(createHearing(testInput)).rejects.toThrow(/Dispute with ID 999999 not found/i);
  });
});
