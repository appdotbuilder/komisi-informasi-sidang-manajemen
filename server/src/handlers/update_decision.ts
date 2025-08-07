
import { db } from '../db';
import { decisionsTable } from '../db/schema';
import { type UpdateDecisionInput, type Decision } from '../schema';
import { eq } from 'drizzle-orm';

export async function updateDecision(input: UpdateDecisionInput): Promise<Decision> {
  try {
    // Build update object with only provided fields
    const updateData: any = {};
    
    if (input.decision_type !== undefined) {
      updateData.decision_type = input.decision_type;
    }
    if (input.decision_content !== undefined) {
      updateData.decision_content = input.decision_content;
    }
    if (input.reasoning !== undefined) {
      updateData.reasoning = input.reasoning;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }
    if (input.decided_by !== undefined) {
      updateData.decided_by = input.decided_by;
    }
    if (input.decision_date !== undefined) {
      updateData.decision_date = input.decision_date;
    }

    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    // Update the decision record
    const result = await db.update(decisionsTable)
      .set(updateData)
      .where(eq(decisionsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Decision with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Decision update failed:', error);
    throw error;
  }
}
