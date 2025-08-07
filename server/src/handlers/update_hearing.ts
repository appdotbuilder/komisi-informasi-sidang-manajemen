
import { db } from '../db';
import { hearingsTable } from '../db/schema';
import { type UpdateHearingInput, type Hearing } from '../schema';
import { eq } from 'drizzle-orm';

export const updateHearing = async (input: UpdateHearingInput): Promise<Hearing> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.hearing_date !== undefined) {
      updateData.hearing_date = input.hearing_date;
    }
    if (input.location !== undefined) {
      updateData.location = input.location;
    }
    if (input.agenda !== undefined) {
      updateData.agenda = input.agenda;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }
    if (input.notes !== undefined) {
      updateData.notes = input.notes;
    }

    // Update the hearing record
    const result = await db.update(hearingsTable)
      .set(updateData)
      .where(eq(hearingsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Hearing with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Hearing update failed:', error);
    throw error;
  }
};
