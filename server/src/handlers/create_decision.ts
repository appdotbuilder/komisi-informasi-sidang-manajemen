
import { db } from '../db';
import { disputesTable, decisionsTable } from '../db/schema';
import { type CreateDecisionInput, type Decision } from '../schema';
import { eq } from 'drizzle-orm';

export const createDecision = async (input: CreateDecisionInput): Promise<Decision> => {
  try {
    // Verify the dispute exists
    const dispute = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, input.dispute_id))
      .execute();

    if (dispute.length === 0) {
      throw new Error(`Dispute with ID ${input.dispute_id} not found`);
    }

    // Generate unique decision number
    const decisionNumber = `PUT-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;

    // Insert decision record
    const result = await db.insert(decisionsTable)
      .values({
        dispute_id: input.dispute_id,
        decision_number: decisionNumber,
        decision_type: input.decision_type,
        decision_content: input.decision_content,
        reasoning: input.reasoning,
        status: 'draft', // Default status as per schema
        decided_by: input.decided_by,
        decision_date: input.decision_date
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Decision creation failed:', error);
    throw error;
  }
};
