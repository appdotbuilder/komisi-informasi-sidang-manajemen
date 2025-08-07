
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type Dispute } from '../schema';
import { eq } from 'drizzle-orm';

export const getDisputeById = async (id: number): Promise<Dispute | null> => {
  try {
    const results = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    return results[0];
  } catch (error) {
    console.error('Failed to fetch dispute by ID:', error);
    throw error;
  }
};
