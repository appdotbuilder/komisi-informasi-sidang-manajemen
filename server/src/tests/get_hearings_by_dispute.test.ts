
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, hearingsTable } from '../db/schema';
import { type CreateDisputeInput, type CreateHearingInput } from '../schema';
import { getHearingsByDispute } from '../handlers/get_hearings_by_dispute';

const testDispute: CreateDisputeInput = {
  title: 'Test Dispute',
  description: 'A dispute for testing hearings',
  applicant_name: 'John Doe',
  applicant_contact: 'john@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane@example.com'
};

describe('getHearingsByDispute', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no hearings exist for dispute', async () => {
    // Create a dispute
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

    const dispute = disputeResult[0];

    const result = await getHearingsByDispute(dispute.id);

    expect(result).toEqual([]);
  });

  it('should return hearings for specific dispute only', async () => {
    // Create two disputes
    const dispute1Result = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        title: 'Dispute 1',
        description: 'First dispute',
        applicant_name: 'John Doe',
        applicant_contact: 'john@example.com',
        respondent_name: 'Jane Smith',
        respondent_contact: 'jane@example.com'
      })
      .returning()
      .execute();

    const dispute2Result = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-002',
        title: 'Dispute 2',
        description: 'Second dispute',
        applicant_name: 'Bob Wilson',
        applicant_contact: 'bob@example.com',
        respondent_name: 'Alice Brown',
        respondent_contact: 'alice@example.com'
      })
      .returning()
      .execute();

    const dispute1 = dispute1Result[0];
    const dispute2 = dispute2Result[0];

    // Create hearings for both disputes
    const hearing1Input: CreateHearingInput = {
      dispute_id: dispute1.id,
      hearing_date: new Date('2024-01-15T10:00:00Z'),
      location: 'Court Room A',
      agenda: 'Initial hearing for dispute 1'
    };

    const hearing2Input: CreateHearingInput = {
      dispute_id: dispute2.id,
      hearing_date: new Date('2024-01-16T14:00:00Z'),
      location: 'Court Room B',
      agenda: 'Initial hearing for dispute 2'
    };

    await db.insert(hearingsTable)
      .values([
        {
          dispute_id: hearing1Input.dispute_id,
          hearing_date: hearing1Input.hearing_date,
          location: hearing1Input.location,
          agenda: hearing1Input.agenda
        },
        {
          dispute_id: hearing2Input.dispute_id,
          hearing_date: hearing2Input.hearing_date,
          location: hearing2Input.location,
          agenda: hearing2Input.agenda
        }
      ])
      .execute();

    const result = await getHearingsByDispute(dispute1.id);

    expect(result).toHaveLength(1);
    expect(result[0].dispute_id).toEqual(dispute1.id);
    expect(result[0].location).toEqual('Court Room A');
    expect(result[0].agenda).toEqual('Initial hearing for dispute 1');
    expect(result[0].status).toEqual('scheduled'); // Default status
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return hearings ordered by hearing date ascending', async () => {
    // Create a dispute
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

    const dispute = disputeResult[0];

    // Create multiple hearings with different dates (insert in reverse order)
    const hearingInputs = [
      {
        dispute_id: dispute.id,
        hearing_date: new Date('2024-03-15T10:00:00Z'), // Latest
        location: 'Court Room A',
        agenda: 'Third hearing'
      },
      {
        dispute_id: dispute.id,
        hearing_date: new Date('2024-01-15T10:00:00Z'), // Earliest
        location: 'Court Room B',
        agenda: 'First hearing'
      },
      {
        dispute_id: dispute.id,
        hearing_date: new Date('2024-02-15T10:00:00Z'), // Middle
        location: 'Court Room C',
        agenda: 'Second hearing'
      }
    ];

    await db.insert(hearingsTable)
      .values(hearingInputs)
      .execute();

    const result = await getHearingsByDispute(dispute.id);

    expect(result).toHaveLength(3);

    // Verify chronological order (earliest first)
    expect(result[0].agenda).toEqual('First hearing');
    expect(result[0].hearing_date).toEqual(new Date('2024-01-15T10:00:00Z'));

    expect(result[1].agenda).toEqual('Second hearing');
    expect(result[1].hearing_date).toEqual(new Date('2024-02-15T10:00:00Z'));

    expect(result[2].agenda).toEqual('Third hearing');
    expect(result[2].hearing_date).toEqual(new Date('2024-03-15T10:00:00Z'));

    // Verify all hearings belong to the correct dispute
    result.forEach(hearing => {
      expect(hearing.dispute_id).toEqual(dispute.id);
      expect(hearing.id).toBeDefined();
      expect(hearing.status).toEqual('scheduled');
      expect(hearing.created_at).toBeInstanceOf(Date);
      expect(hearing.updated_at).toBeInstanceOf(Date);
    });
  });

  it('should return empty array for non-existent dispute', async () => {
    const result = await getHearingsByDispute(99999);

    expect(result).toEqual([]);
  });
});
