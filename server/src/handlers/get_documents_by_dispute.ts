
import { db } from '../db';
import { documentsTable } from '../db/schema';
import { type Document } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getDocumentsByDispute(disputeId: number): Promise<Document[]> {
  try {
    const results = await db.select()
      .from(documentsTable)
      .where(eq(documentsTable.dispute_id, disputeId))
      .orderBy(desc(documentsTable.document_type), desc(documentsTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch documents by dispute:', error);
    throw error;
  }
}
