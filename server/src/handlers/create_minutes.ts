
import { db } from '../db';
import { minutesTable } from '../db/schema';
import { type CreateMinutesInput, type Minutes } from '../schema';

export const createMinutes = async (input: CreateMinutesInput): Promise<Minutes> => {
  try {
    // Insert minutes record
    const result = await db.insert(minutesTable)
      .values({
        hearing_id: input.hearing_id,
        content: input.content,
        attendees: input.attendees,
        key_points: input.key_points,
        created_by: input.created_by
      })
      .returning()
      .execute();

    // Return the first (and only) inserted record
    return result[0];
  } catch (error) {
    console.error('Minutes creation failed:', error);
    throw error;
  }
};
