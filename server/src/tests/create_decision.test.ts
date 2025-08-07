
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, decisionsTable } from '../db/schema';
import { type CreateDecisionInput } from '../schema';
import { createDecision } from '../handlers/create_decision';
import { eq } from 'drizzle-orm';

describe('createDecision', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testDisputeId: number;

  beforeEach(async () => {
    // Create a test dispute for foreign key reference
    const dispute = await db.insert(disputesTable)
      .values({
        case_number: 'TEST-2024-001',
        title: 'Test Dispute',
        description: 'A dispute for testing decisions',
        applicant_name: 'John Doe',
        applicant_contact: 'john@example.com',
        respondent_name: 'Jane Smith',
        respondent_contact: 'jane@example.com'
      })
      .returning()
      .execute();

    testDisputeId = dispute[0].id;
  });

  const testInput: CreateDecisionInput = {
    dispute_id: 0, // Will be set in beforeEach
    decision_type: 'granted',
    decision_content: 'The application is granted in full.',
    reasoning: 'Based on the evidence provided, the applicant has met all requirements.',
    decided_by: 'Judge Johnson',
    decision_date: new Date('2024-01-15')
  };

  it('should create a decision', async () => {
    const input = { ...testInput, dispute_id: testDisputeId };
    const result = await createDecision(input);

    // Basic field validation
    expect(result.dispute_id).toEqual(testDisputeId);
    expect(result.decision_type).toEqual('granted');
    expect(result.decision_content).toEqual('The application is granted in full.');
    expect(result.reasoning).toEqual(testInput.reasoning);
    expect(result.status).toEqual('draft');
    expect(result.decided_by).toEqual('Judge Johnson');
    expect(result.decision_date).toEqual(testInput.decision_date);
    expect(result.id).toBeDefined();
    expect(result.decision_number).toMatch(/^PUT-\d{4}-\d{4}$/);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save decision to database', async () => {
    const input = { ...testInput, dispute_id: testDisputeId };
    const result = await createDecision(input);

    // Query database to verify persistence
    const decisions = await db.select()
      .from(decisionsTable)
      .where(eq(decisionsTable.id, result.id))
      .execute();

    expect(decisions).toHaveLength(1);
    expect(decisions[0].dispute_id).toEqual(testDisputeId);
    expect(decisions[0].decision_type).toEqual('granted');
    expect(decisions[0].decision_content).toEqual('The application is granted in full.');
    expect(decisions[0].status).toEqual('draft');
    expect(decisions[0].decision_number).toMatch(/^PUT-\d{4}-\d{4}$/);
    expect(decisions[0].created_at).toBeInstanceOf(Date);
  });

  it('should generate unique decision numbers', async () => {
    const input = { ...testInput, dispute_id: testDisputeId };
    
    const result1 = await createDecision(input);
    const result2 = await createDecision(input);

    expect(result1.decision_number).toBeDefined();
    expect(result2.decision_number).toBeDefined();
    expect(result1.decision_number).not.toEqual(result2.decision_number);
    expect(result1.decision_number).toMatch(/^PUT-\d{4}-\d{4}$/);
    expect(result2.decision_number).toMatch(/^PUT-\d{4}-\d{4}$/);
  });

  it('should reject invalid dispute_id', async () => {
    const input = { ...testInput, dispute_id: 99999 };
    
    await expect(createDecision(input)).rejects.toThrow(/dispute.*not found/i);
  });

  it('should handle different decision types', async () => {
    const rejectedInput = { 
      ...testInput, 
      dispute_id: testDisputeId,
      decision_type: 'rejected' as const,
      decision_content: 'The application is rejected.',
      reasoning: 'Insufficient evidence provided.'
    };

    const result = await createDecision(rejectedInput);

    expect(result.decision_type).toEqual('rejected');
    expect(result.decision_content).toEqual('The application is rejected.');
    expect(result.reasoning).toEqual('Insufficient evidence provided.');
    expect(result.status).toEqual('draft');
  });

  it('should set default status to draft', async () => {
    const input = { ...testInput, dispute_id: testDisputeId };
    const result = await createDecision(input);

    expect(result.status).toEqual('draft');

    // Verify in database
    const decisions = await db.select()
      .from(decisionsTable)
      .where(eq(decisionsTable.id, result.id))
      .execute();

    expect(decisions[0].status).toEqual('draft');
  });
});
