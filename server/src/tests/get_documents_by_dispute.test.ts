
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, documentsTable } from '../db/schema';
import { type CreateDisputeInput, type CreateDocumentInput } from '../schema';
import { getDocumentsByDispute } from '../handlers/get_documents_by_dispute';

// Test data
const testDispute: CreateDisputeInput = {
  title: 'Test Dispute',
  description: 'A dispute for testing',
  applicant_name: 'John Doe',
  applicant_contact: 'john@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane@example.com'
};

const testDocument1: CreateDocumentInput = {
  dispute_id: 1,
  hearing_id: null,
  title: 'Application Document',
  description: 'Initial application',
  file_path: '/files/application.pdf',
  file_name: 'application.pdf',
  file_size: 1024,
  document_type: 'application',
  uploaded_by: 'John Doe'
};

const testDocument2: CreateDocumentInput = {
  dispute_id: 1,
  hearing_id: null,
  title: 'Evidence Document',
  description: 'Supporting evidence',
  file_path: '/files/evidence.pdf',
  file_name: 'evidence.pdf',
  file_size: 2048,
  document_type: 'evidence',
  uploaded_by: 'John Doe'
};

const testDocument3: CreateDocumentInput = {
  dispute_id: 2,
  hearing_id: null,
  title: 'Other Dispute Document',
  description: 'Document for different dispute',
  file_path: '/files/other.pdf',
  file_name: 'other.pdf',
  file_size: 1500,
  document_type: 'other',
  uploaded_by: 'Jane Smith'
};

describe('getDocumentsByDispute', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return documents for specific dispute', async () => {
    // Create test disputes
    const dispute1 = await db.insert(disputesTable)
      .values({
        case_number: 'CASE001',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    const dispute2 = await db.insert(disputesTable)
      .values({
        case_number: 'CASE002',
        title: 'Another Dispute',
        description: 'Another dispute for testing',
        applicant_name: 'Bob Wilson',
        applicant_contact: 'bob@example.com',
        respondent_name: 'Alice Johnson',
        respondent_contact: 'alice@example.com'
      })
      .returning()
      .execute();

    // Create test documents
    await db.insert(documentsTable)
      .values([
        {
          ...testDocument1,
          dispute_id: dispute1[0].id
        },
        {
          ...testDocument2,
          dispute_id: dispute1[0].id
        },
        {
          ...testDocument3,
          dispute_id: dispute2[0].id
        }
      ])
      .execute();

    const result = await getDocumentsByDispute(dispute1[0].id);

    // Should return only documents for dispute1
    expect(result).toHaveLength(2);
    expect(result[0].title).toEqual('Evidence Document');
    expect(result[0].document_type).toEqual('evidence');
    expect(result[0].dispute_id).toEqual(dispute1[0].id);
    expect(result[1].title).toEqual('Application Document');
    expect(result[1].document_type).toEqual('application');
    expect(result[1].dispute_id).toEqual(dispute1[0].id);
  });

  it('should return empty array for dispute with no documents', async () => {
    // Create dispute without documents
    const dispute = await db.insert(disputesTable)
      .values({
        case_number: 'CASE001',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    const result = await getDocumentsByDispute(dispute[0].id);

    expect(result).toHaveLength(0);
  });

  it('should return documents ordered by type and date', async () => {
    // Create test dispute
    const dispute = await db.insert(disputesTable)
      .values({
        case_number: 'CASE001',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();

    // Create documents with different types
    await db.insert(documentsTable)
      .values([
        {
          ...testDocument1,
          dispute_id: dispute[0].id,
          document_type: 'application'
        },
        {
          ...testDocument2,
          dispute_id: dispute[0].id,
          document_type: 'evidence'
        },
        {
          dispute_id: dispute[0].id,
          hearing_id: null,
          title: 'Response Document',
          description: 'Response to application',
          file_path: '/files/response.pdf',
          file_name: 'response.pdf',
          file_size: 1800,
          document_type: 'response',
          uploaded_by: 'Jane Smith'
        }
      ])
      .execute();

    const result = await getDocumentsByDispute(dispute[0].id);

    expect(result).toHaveLength(3);
    // Should be ordered by document_type DESC, created_at DESC
    const documentTypes = result.map(doc => doc.document_type);
    expect(documentTypes[0]).toEqual('response');
    expect(documentTypes[1]).toEqual('evidence');
    expect(documentTypes[2]).toEqual('application');
  });

  it('should return empty array for non-existent dispute', async () => {
    const result = await getDocumentsByDispute(999);

    expect(result).toHaveLength(0);
  });
});
