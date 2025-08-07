
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type UpdateDisputeInput, type Dispute } from '../schema';
import { eq } from 'drizzle-orm';

export async function updateDispute(input: UpdateDisputeInput): Promise<Dispute> {
  try {
    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date() // Always update the timestamp
    };

    if (input.title !== undefined) {
      updateData.title = input.title;
    }
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    if (input.applicant_name !== undefined) {
      updateData.applicant_name = input.applicant_name;
    }
    if (input.applicant_contact !== undefined) {
      updateData.applicant_contact = input.applicant_contact;
    }
    if (input.respondent_name !== undefined) {
      updateData.respondent_name = input.respondent_name;
    }
    if (input.respondent_contact !== undefined) {
      updateData.respondent_contact = input.respondent_contact;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    // Update the dispute record
    const result = await db.update(disputesTable)
      .set(updateData)
      .where(eq(disputesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Dispute with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Dispute update failed:', error);
    throw error;
  }
}
