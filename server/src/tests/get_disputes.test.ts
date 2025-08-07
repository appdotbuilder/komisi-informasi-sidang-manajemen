
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type CreateDisputeInput } from '../schema';
import { getDisputes } from '../handlers/get_disputes';

const testDispute1: CreateDisputeInput = {
  title: 'Property Boundary Dispute',
  description: 'Dispute regarding property line between neighbors',
  applicant_name: 'John Smith',
  applicant_contact: 'john.smith@email.com',
  respondent_name: 'Jane Doe',
  respondent_contact: 'jane.doe@email.com'
};

const testDispute2: CreateDisputeInput = {
  title: 'Contract Violation',
  description: 'Alleged breach of service contract terms',
  applicant_name: 'Alice Johnson',
  applicant_contact: 'alice.johnson@email.com',
  respondent_name: 'Bob Wilson',
  respondent_contact: null
};

describe('getDisputes', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no disputes exist', async () => {
    const result = await getDisputes();
    expect(result).toEqual([]);
  });

  it('should return all disputes', async () => {
    // Create test disputes
    await db.insert(disputesTable)
      .values([
        {
          case_number: 'CASE-001',
          title: testDispute1.title,
          description: testDispute1.description,
          applicant_name: testDispute1.applicant_name,
          applicant_contact: testDispute1.applicant_contact,
          respondent_name: testDispute1.respondent_name,
          respondent_contact: testDispute1.respondent_contact
        },
        {
          case_number: 'CASE-002',
          title: testDispute2.title,
          description: testDispute2.description,
          applicant_name: testDispute2.applicant_name,
          applicant_contact: testDispute2.applicant_contact,
          respondent_name: testDispute2.respondent_name,
          respondent_contact: testDispute2.respondent_contact
        }
      ])
      .execute();

    const result = await getDisputes();

    expect(result).toHaveLength(2);
    
    // Check first dispute
    const dispute1 = result.find(d => d.title === 'Property Boundary Dispute');
    expect(dispute1).toBeDefined();
    expect(dispute1!.case_number).toEqual('CASE-001');
    expect(dispute1!.description).toEqual(testDispute1.description);
    expect(dispute1!.applicant_name).toEqual('John Smith');
    expect(dispute1!.applicant_contact).toEqual('john.smith@email.com');
    expect(dispute1!.respondent_name).toEqual('Jane Doe');
    expect(dispute1!.respondent_contact).toEqual('jane.doe@email.com');
    expect(dispute1!.status).toEqual('registered');
    expect(dispute1!.id).toBeDefined();
    expect(dispute1!.registered_date).toBeInstanceOf(Date);
    expect(dispute1!.created_at).toBeInstanceOf(Date);
    expect(dispute1!.updated_at).toBeInstanceOf(Date);

    // Check second dispute
    const dispute2 = result.find(d => d.title === 'Contract Violation');
    expect(dispute2).toBeDefined();
    expect(dispute2!.case_number).toEqual('CASE-002');
    expect(dispute2!.description).toEqual(testDispute2.description);
    expect(dispute2!.applicant_name).toEqual('Alice Johnson');
    expect(dispute2!.applicant_contact).toEqual('alice.johnson@email.com');
    expect(dispute2!.respondent_name).toEqual('Bob Wilson');
    expect(dispute2!.respondent_contact).toBeNull();
    expect(dispute2!.status).toEqual('registered');
  });

  it('should return disputes with different statuses', async () => {
    // Create disputes with different statuses
    await db.insert(disputesTable)
      .values([
        {
          case_number: 'CASE-001',
          title: 'Registered Dispute',
          description: 'A newly registered dispute',
          applicant_name: 'Test Applicant',
          applicant_contact: 'test@email.com',
          respondent_name: 'Test Respondent',
          respondent_contact: 'respondent@email.com',
          status: 'registered'
        },
        {
          case_number: 'CASE-002',
          title: 'Scheduled Dispute',
          description: 'A dispute with hearing scheduled',
          applicant_name: 'Another Applicant',
          applicant_contact: 'another@email.com',
          respondent_name: 'Another Respondent',
          respondent_contact: null,
          status: 'scheduled'
        },
        {
          case_number: 'CASE-003',
          title: 'Completed Dispute',
          description: 'A completed dispute',
          applicant_name: 'Final Applicant',
          applicant_contact: 'final@email.com',
          respondent_name: 'Final Respondent',
          respondent_contact: 'final.respondent@email.com',
          status: 'completed'
        }
      ])
      .execute();

    const result = await getDisputes();

    expect(result).toHaveLength(3);
    
    const statuses = result.map(d => d.status);
    expect(statuses).toContain('registered');
    expect(statuses).toContain('scheduled');
    expect(statuses).toContain('completed');
  });
});
