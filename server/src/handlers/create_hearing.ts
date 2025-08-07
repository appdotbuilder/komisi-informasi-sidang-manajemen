
import { db } from '../db';
import { hearingsTable, disputesTable } from '../db/schema';
import { type CreateHearingInput, type Hearing } from '../schema';
import { eq } from 'drizzle-orm';

export const createHearing = async (input: CreateHearingInput): Promise<Hearing> => {
  try {
    // Verify that the dispute exists
    const dispute = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, input.dispute_id))
      .execute();

    if (dispute.length === 0) {
      throw new Error(`Dispute with ID ${input.dispute_id} not found`);
    }

    // Insert hearing record
    const result = await db.insert(hearingsTable)
      .values({
        dispute_id: input.dispute_id,
        hearing_date: input.hearing_date,
        location: input.location,
        agenda: input.agenda,
        status: 'scheduled' // Default status for new hearings
      })
      .returning()
      .execute();

    // Update dispute status to 'scheduled' if not already in progress or completed
    const currentDisputeStatus = dispute[0].status;
    if (currentDisputeStatus === 'registered') {
      await db.update(disputesTable)
        .set({ 
          status: 'scheduled',
          updated_at: new Date()
        })
        .where(eq(disputesTable.id, input.dispute_id))
        .execute();
    }

    return result[0];
  } catch (error) {
    console.error('Hearing creation failed:', error);
    throw error;
  }
};
