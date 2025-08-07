
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, hearingsTable, minutesTable } from '../db/schema';
import { getMinutesByHearing } from '../handlers/get_minutes_by_hearing';

describe('getMinutesByHearing', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no minutes exist for hearing', async () => {
    const result = await getMinutesByHearing(999);
    expect(result).toEqual([]);
  });

  it('should return minutes for a specific hearing', async () => {
    // Create prerequisite dispute
    const dispute = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        title: 'Test Dispute',
        description: 'Test Description',
        applicant_name: 'John Doe',
        applicant_contact: 'john@example.com',
        respondent_name: 'Jane Smith',
        respondent_contact: 'jane@example.com'
      })
      .returning()
      .execute();

    // Create hearing
    const hearing = await db.insert(hearingsTable)
      .values({
        dispute_id: dispute[0].id,
        hearing_date: new Date('2024-01-15T10:00:00Z'),
        location: 'Room 101',
        agenda: 'Initial hearing'
      })
      .returning()
      .execute();

    // Create minutes for the hearing
    const minutesData = await db.insert(minutesTable)
      .values({
        hearing_id: hearing[0].id,
        content: 'Meeting minutes content',
        attendees: 'John Doe, Jane Smith, Judge Wilson',
        key_points: 'Key discussion points',
        created_by: 'Judge Wilson'
      })
      .returning()
      .execute();

    const result = await getMinutesByHearing(hearing[0].id);

    expect(result).toHaveLength(1);
    expect(result[0].id).toEqual(minutesData[0].id);
    expect(result[0].hearing_id).toEqual(hearing[0].id);
    expect(result[0].content).toEqual('Meeting minutes content');
    expect(result[0].attendees).toEqual('John Doe, Jane Smith, Judge Wilson');
    expect(result[0].key_points).toEqual('Key discussion points');
    expect(result[0].created_by).toEqual('Judge Wilson');
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return multiple minutes ordered by creation date (newest first)', async () => {
    // Create prerequisite dispute
    const dispute = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-002',
        title: 'Test Dispute 2',
        description: 'Test Description 2',
        applicant_name: 'Alice Brown',
        applicant_contact: 'alice@example.com',
        respondent_name: 'Bob Green',
        respondent_contact: 'bob@example.com'
      })
      .returning()
      .execute();

    // Create hearing
    const hearing = await db.insert(hearingsTable)
      .values({
        dispute_id: dispute[0].id,
        hearing_date: new Date('2024-01-20T14:00:00Z'),
        location: 'Room 202',
        agenda: 'Follow-up hearing'
      })
      .returning()
      .execute();

    // Create first minutes (older)
    const firstMinutes = await db.insert(minutesTable)
      .values({
        hearing_id: hearing[0].id,
        content: 'First meeting minutes',
        attendees: 'Alice Brown, Bob Green',
        key_points: 'Initial points',
        created_by: 'Court Clerk'
      })
      .returning()
      .execute();

    // Wait a bit to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    // Create second minutes (newer)
    const secondMinutes = await db.insert(minutesTable)
      .values({
        hearing_id: hearing[0].id,
        content: 'Updated meeting minutes',
        attendees: 'Alice Brown, Bob Green, Judge Smith',
        key_points: 'Updated points',
        created_by: 'Judge Smith'
      })
      .returning()
      .execute();

    const result = await getMinutesByHearing(hearing[0].id);

    expect(result).toHaveLength(2);
    // Should be ordered by created_at DESC (newest first)
    expect(result[0].id).toEqual(secondMinutes[0].id);
    expect(result[0].content).toEqual('Updated meeting minutes');
    expect(result[1].id).toEqual(firstMinutes[0].id);
    expect(result[1].content).toEqual('First meeting minutes');
    
    // Verify timestamps are in descending order
    expect(result[0].created_at >= result[1].created_at).toBe(true);
  });

  it('should only return minutes for the specified hearing', async () => {
    // Create prerequisite dispute
    const dispute = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-003',
        title: 'Test Dispute 3',
        description: 'Test Description 3',
        applicant_name: 'Carol White',
        applicant_contact: 'carol@example.com',
        respondent_name: 'David Black',
        respondent_contact: 'david@example.com'
      })
      .returning()
      .execute();

    // Create two hearings
    const hearing1 = await db.insert(hearingsTable)
      .values({
        dispute_id: dispute[0].id,
        hearing_date: new Date('2024-01-25T09:00:00Z'),
        location: 'Room 301',
        agenda: 'First hearing'
      })
      .returning()
      .execute();

    const hearing2 = await db.insert(hearingsTable)
      .values({
        dispute_id: dispute[0].id,
        hearing_date: new Date('2024-01-26T11:00:00Z'),
        location: 'Room 302',
        agenda: 'Second hearing'
      })
      .returning()
      .execute();

    // Create minutes for both hearings
    await db.insert(minutesTable)
      .values({
        hearing_id: hearing1[0].id,
        content: 'Minutes for hearing 1',
        attendees: 'Carol White, David Black',
        created_by: 'Court Clerk'
      })
      .execute();

    await db.insert(minutesTable)
      .values({
        hearing_id: hearing2[0].id,
        content: 'Minutes for hearing 2',
        attendees: 'Carol White, David Black, Mediator',
        created_by: 'Mediator'
      })
      .execute();

    // Get minutes for hearing 1 only
    const result = await getMinutesByHearing(hearing1[0].id);

    expect(result).toHaveLength(1);
    expect(result[0].hearing_id).toEqual(hearing1[0].id);
    expect(result[0].content).toEqual('Minutes for hearing 1');
  });
});
