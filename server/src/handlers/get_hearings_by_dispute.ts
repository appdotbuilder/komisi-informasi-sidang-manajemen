
import { db } from '../db';
import { hearingsTable } from '../db/schema';
import { type Hearing } from '../schema';
import { eq, asc } from 'drizzle-orm';

export async function getHearingsByDispute(disputeId: number): Promise<Hearing[]> {
  try {
    const results = await db.select()
      .from(hearingsTable)
      .where(eq(hearingsTable.dispute_id, disputeId))
      .orderBy(asc(hearingsTable.hearing_date))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get hearings by dispute:', error);
    throw error;
  }
}
