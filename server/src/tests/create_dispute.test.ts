
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable } from '../db/schema';
import { type CreateDisputeInput } from '../schema';
import { createDispute } from '../handlers/create_dispute';
import { eq } from 'drizzle-orm';

// Complete test input with all required fields
const testInput: CreateDisputeInput = {
  title: 'Information Access Dispute',
  description: 'Request for access to public records was denied without proper justification',
  applicant_name: 'John Doe',
  applicant_contact: 'john.doe@email.com',
  respondent_name: 'City Administration',
  respondent_contact: 'admin@city.gov'
};

describe('createDispute', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a dispute with all required fields', async () => {
    const result = await createDispute(testInput);

    // Validate all fields are properly set
    expect(result.title).toEqual('Information Access Dispute');
    expect(result.description).toEqual(testInput.description);
    expect(result.applicant_name).toEqual('John Doe');
    expect(result.applicant_contact).toEqual('john.doe@email.com');
    expect(result.respondent_name).toEqual('City Administration');
    expect(result.respondent_contact).toEqual('admin@city.gov');
    
    // Validate generated/default fields
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.status).toEqual('registered');
    expect(result.registered_date).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should generate unique case number with correct format', async () => {
    const result = await createDispute(testInput);

    // Validate case number format: KI-YYYY-NNNN
    expect(result.case_number).toMatch(/^KI-\d{4}-\d{4}$/);
    
    // Should include current year
    const currentYear = new Date().getFullYear();
    expect(result.case_number).toContain(`KI-${currentYear}-`);
  });

  it('should save dispute to database correctly', async () => {
    const result = await createDispute(testInput);

    // Query database to verify record was saved
    const disputes = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, result.id))
      .execute();

    expect(disputes).toHaveLength(1);
    const savedDispute = disputes[0];
    
    // Verify all fields were saved correctly
    expect(savedDispute.case_number).toEqual(result.case_number);
    expect(savedDispute.title).toEqual('Information Access Dispute');
    expect(savedDispute.description).toEqual(testInput.description);
    expect(savedDispute.applicant_name).toEqual('John Doe');
    expect(savedDispute.applicant_contact).toEqual('john.doe@email.com');
    expect(savedDispute.respondent_name).toEqual('City Administration');
    expect(savedDispute.respondent_contact).toEqual('admin@city.gov');
    expect(savedDispute.status).toEqual('registered');
    expect(savedDispute.registered_date).toBeInstanceOf(Date);
    expect(savedDispute.created_at).toBeInstanceOf(Date);
    expect(savedDispute.updated_at).toBeInstanceOf(Date);
  });

  it('should handle null respondent contact', async () => {
    const inputWithNullContact: CreateDisputeInput = {
      ...testInput,
      respondent_contact: null
    };

    const result = await createDispute(inputWithNullContact);

    expect(result.respondent_contact).toBeNull();

    // Verify in database
    const disputes = await db.select()
      .from(disputesTable)
      .where(eq(disputesTable.id, result.id))
      .execute();

    expect(disputes[0].respondent_contact).toBeNull();
  });

  it('should generate different case numbers for multiple disputes', async () => {
    const result1 = await createDispute(testInput);
    const result2 = await createDispute({
      ...testInput,
      title: 'Second Dispute'
    });

    // Case numbers should be different
    expect(result1.case_number).not.toEqual(result2.case_number);
    
    // But both should follow the same format
    expect(result1.case_number).toMatch(/^KI-\d{4}-\d{4}$/);
    expect(result2.case_number).toMatch(/^KI-\d{4}-\d{4}$/);
  });

  it('should set timestamps correctly', async () => {
    const beforeCreation = new Date();
    const result = await createDispute(testInput);
    const afterCreation = new Date();

    // All timestamps should be within the test execution timeframe
    expect(result.registered_date.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.registered_date.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
  });
});
