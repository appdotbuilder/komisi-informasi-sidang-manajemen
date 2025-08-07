
import { db } from '../db';
import { disputesTable, documentsTable, hearingsTable } from '../db/schema';
import { type CreateDocumentInput, type Document } from '../schema';
import { eq } from 'drizzle-orm';

export const createDocument = async (input: CreateDocumentInput): Promise<Document> => {
  try {
    // Verify that the referenced dispute exists
    const dispute = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, input.dispute_id))
      .execute();

    if (dispute.length === 0) {
      throw new Error(`Dispute with id ${input.dispute_id} not found`);
    }

    // If hearing_id is provided, verify that it exists and belongs to the dispute
    if (input.hearing_id !== null) {
      const hearing = await db.select()
        .from(hearingsTable)
        .where(eq(hearingsTable.id, input.hearing_id))
        .execute();

      if (hearing.length === 0) {
        throw new Error(`Hearing with id ${input.hearing_id} not found`);
      }

      if (hearing[0].dispute_id !== input.dispute_id) {
        throw new Error(`Hearing ${input.hearing_id} does not belong to dispute ${input.dispute_id}`);
      }
    }

    // Insert document record
    const result = await db.insert(documentsTable)
      .values({
        dispute_id: input.dispute_id,
        hearing_id: input.hearing_id,
        title: input.title,
        description: input.description,
        file_path: input.file_path,
        file_name: input.file_name,
        file_size: input.file_size,
        document_type: input.document_type,
        uploaded_by: input.uploaded_by
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Document creation failed:', error);
    throw error;
  }
};
