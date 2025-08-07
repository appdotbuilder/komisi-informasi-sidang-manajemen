
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type CreateDisputeInput, type Dispute } from '../schema';

export const createDispute = async (input: CreateDisputeInput): Promise<Dispute> => {
  try {
    // Generate unique case number with format KI-YYYY-NNNN
    const currentYear = new Date().getFullYear();
    const randomNumber = Math.floor(Math.random() * 10000);
    const caseNumber = `KI-${currentYear}-${String(randomNumber).padStart(4, '0')}`;

    // Insert dispute record
    const result = await db.insert(disputesTable)
      .values({
        case_number: caseNumber,
        title: input.title,
        description: input.description,
        applicant_name: input.applicant_name,
        applicant_contact: input.applicant_contact,
        respondent_name: input.respondent_name,
        respondent_contact: input.respondent_contact,
        // status defaults to 'registered' in schema
        // registered_date, created_at, updated_at default to now() in schema
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Dispute creation failed:', error);
    throw error;
  }
};
