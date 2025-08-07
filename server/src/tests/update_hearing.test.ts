
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, hearingsTable } from '../db/schema';
import { type CreateDisputeInput, type CreateHearingInput, type UpdateHearingInput } from '../schema';
import { updateHearing } from '../handlers/update_hearing';
import { eq } from 'drizzle-orm';

// Test data
const testDispute: CreateDisputeInput = {
  title: 'Test Dispute',
  description: 'A dispute for testing',
  applicant_name: 'John Doe',
  applicant_contact: 'john@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane@example.com'
};

const testHearing: CreateHearingInput = {
  dispute_id: 1,
  hearing_date: new Date('2024-02-15T10:00:00Z'),
  location: 'Court Room A',
  agenda: 'Initial hearing agenda'
};

describe('updateHearing', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update hearing basic details', async () => {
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

    // Create hearing to update
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: testHearing.hearing_date,
        location: testHearing.location,
        agenda: testHearing.agenda
      })
      .returning()
      .execute();

    const originalHearing = hearingResult[0];
    const updateInput: UpdateHearingInput = {
      id: originalHearing.id,
      location: 'Court Room B',
      agenda: 'Updated agenda with new items'
    };

    const result = await updateHearing(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(originalHearing.id);
    expect(result.location).toEqual('Court Room B');
    expect(result.agenda).toEqual('Updated agenda with new items');
    expect(result.updated_at).not.toEqual(originalHearing.updated_at);
    
    // Verify unchanged fields
    expect(result.dispute_id).toEqual(originalHearing.dispute_id);
    expect(result.hearing_date).toEqual(originalHearing.hearing_date);
    expect(result.status).toEqual(originalHearing.status);
    expect(result.created_at).toEqual(originalHearing.created_at);
  });

  it('should update hearing status', async () => {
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

    // Create hearing to update
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: testHearing.hearing_date,
        location: testHearing.location,
        agenda: testHearing.agenda
      })
      .returning()
      .execute();

    const updateInput: UpdateHearingInput = {
      id: hearingResult[0].id,
      status: 'completed',
      notes: 'Hearing completed successfully'
    };

    const result = await updateHearing(updateInput);

    expect(result.status).toEqual('completed');
    expect(result.notes).toEqual('Hearing completed successfully');
  });

  it('should reschedule hearing date', async () => {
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

    // Create hearing to update
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: testHearing.hearing_date,
        location: testHearing.location,
        agenda: testHearing.agenda
      })
      .returning()
      .execute();

    const newDate = new Date('2024-03-20T14:00:00Z');
    const updateInput: UpdateHearingInput = {
      id: hearingResult[0].id,
      hearing_date: newDate,
      status: 'postponed'
    };

    const result = await updateHearing(updateInput);

    expect(result.hearing_date).toEqual(newDate);
    expect(result.status).toEqual('postponed');
  });

  it('should save updated hearing to database', async () => {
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

    // Create hearing to update
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: testHearing.hearing_date,
        location: testHearing.location,
        agenda: testHearing.agenda
      })
      .returning()
      .execute();

    const updateInput: UpdateHearingInput = {
      id: hearingResult[0].id,
      location: 'Virtual Meeting Room',
      agenda: 'Remote hearing via video conference'
    };

    const result = await updateHearing(updateInput);

    // Verify changes are persisted in database
    const savedHearing = await db.select()
      .from(hearingsTable)
      .where(eq(hearingsTable.id, result.id))
      .execute();

    expect(savedHearing).toHaveLength(1);
    expect(savedHearing[0].location).toEqual('Virtual Meeting Room');
    expect(savedHearing[0].agenda).toEqual('Remote hearing via video conference');
    expect(savedHearing[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent hearing', async () => {
    const updateInput: UpdateHearingInput = {
      id: 999,
      location: 'New Location'
    };

    await expect(updateHearing(updateInput)).rejects.toThrow(/Hearing with id 999 not found/i);
  });

  it('should handle null notes correctly', async () => {
    // Create prerequisite dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-005',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    // Create hearing to update
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: testHearing.hearing_date,
        location: testHearing.location,
        agenda: testHearing.agenda
      })
      .returning()
      .execute();

    const updateInput: UpdateHearingInput = {
      id: hearingResult[0].id,
      notes: null
    };

    const result = await updateHearing(updateInput);

    expect(result.notes).toBeNull();
  });
});
