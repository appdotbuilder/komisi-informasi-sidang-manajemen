
import { db } from '../db';
import { decisionsTable } from '../db/schema';
import { type Decision } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getDecisionsByDispute(disputeId: number): Promise<Decision[]> {
  try {
    const results = await db.select()
      .from(decisionsTable)
      .where(eq(decisionsTable.dispute_id, disputeId))
      .orderBy(desc(decisionsTable.decision_date))
      .execute();

    return results;
  } catch (error) {
    console.error('Get decisions by dispute failed:', error);
    throw error;
  }
}
