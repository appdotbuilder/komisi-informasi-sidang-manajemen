
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, hearingsTable, minutesTable } from '../db/schema';
import { type CreateMinutesInput } from '../schema';
import { createMinutes } from '../handlers/create_minutes';
import { eq } from 'drizzle-orm';

describe('createMinutes', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testHearingId: number;

  beforeEach(async () => {
    // Create a test dispute first
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'TEST-2024-001',
        title: 'Test Dispute',
        description: 'A test dispute for minutes testing',
        applicant_name: 'John Doe',
        applicant_contact: 'john@example.com',
        respondent_name: 'Jane Smith',
        respondent_contact: 'jane@example.com'
      })
      .returning()
      .execute();

    // Create a test hearing
    const hearingResult = await db.insert(hearingsTable)
      .values({
        dispute_id: disputeResult[0].id,
        hearing_date: new Date('2024-12-01T10:00:00Z'),
        location: 'Conference Room A',
        agenda: 'Preliminary hearing'
      })
      .returning()
      .execute();

    testHearingId = hearingResult[0].id;
  });

  const testInput: CreateMinutesInput = {
    hearing_id: 0, // Will be set dynamically in tests
    content: 'The hearing began at 10:00 AM with all parties present. The applicant presented their case regarding the property dispute.',
    attendees: 'Judge Smith, John Doe (Applicant), Jane Smith (Respondent), Attorney Brown',
    key_points: 'Property boundaries discussed, evidence submitted, next hearing scheduled',
    created_by: 'Judge Smith'
  };

  it('should create minutes', async () => {
    const input = { ...testInput, hearing_id: testHearingId };
    const result = await createMinutes(input);

    expect(result.hearing_id).toEqual(testHearingId);
    expect(result.content).toEqual(testInput.content);
    expect(result.attendees).toEqual(testInput.attendees);
    expect(result.key_points).toEqual(testInput.key_points);
    expect(result.created_by).toEqual(testInput.created_by);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save minutes to database', async () => {
    const input = { ...testInput, hearing_id: testHearingId };
    const result = await createMinutes(input);

    const minutes = await db.select()
      .from(minutesTable)
      .where(eq(minutesTable.id, result.id))
      .execute();

    expect(minutes).toHaveLength(1);
    expect(minutes[0].hearing_id).toEqual(testHearingId);
    expect(minutes[0].content).toEqual(testInput.content);
    expect(minutes[0].attendees).toEqual(testInput.attendees);
    expect(minutes[0].key_points).toEqual(testInput.key_points);
    expect(minutes[0].created_by).toEqual(testInput.created_by);
    expect(minutes[0].created_at).toBeInstanceOf(Date);
    expect(minutes[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create minutes with null key_points', async () => {
    const input = { ...testInput, hearing_id: testHearingId, key_points: null };
    const result = await createMinutes(input);

    expect(result.key_points).toBeNull();

    const minutes = await db.select()
      .from(minutesTable)
      .where(eq(minutesTable.id, result.id))
      .execute();

    expect(minutes[0].key_points).toBeNull();
  });

  it('should fail with invalid hearing_id', async () => {
    const input = { ...testInput, hearing_id: 99999 };

    await expect(createMinutes(input)).rejects.toThrow(/violates foreign key constraint/i);
  });
});
