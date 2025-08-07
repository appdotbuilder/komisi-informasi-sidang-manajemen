
import { db } from '../db';
import { minutesTable } from '../db/schema';
import { eq, desc } from 'drizzle-orm';
import { type Minutes } from '../schema';

export const getMinutesByHearing = async (hearingId: number): Promise<Minutes[]> => {
  try {
    const result = await db.select()
      .from(minutesTable)
      .where(eq(minutesTable.hearing_id, hearingId))
      .orderBy(desc(minutesTable.created_at))
      .execute();

    return result;
  } catch (error) {
    console.error('Failed to get minutes by hearing:', error);
    throw error;
  }
};
