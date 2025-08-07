
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, decisionsTable } from '../db/schema';
import { type UpdateDecisionInput, type CreateDisputeInput } from '../schema';
import { updateDecision } from '../handlers/update_decision';
import { eq } from 'drizzle-orm';

// Create test dispute first
const testDispute: CreateDisputeInput = {
  title: 'Test Dispute',
  description: 'A dispute for testing',
  applicant_name: 'John Doe',
  applicant_contact: 'john@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane@example.com'
};

describe('updateDecision', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let disputeId: number;
  let decisionId: number;

  beforeEach(async () => {
    // Create dispute first
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'TEST-2024-0001',
        title: testDispute.title,
        description: testDispute.description,
        applicant_name: testDispute.applicant_name,
        applicant_contact: testDispute.applicant_contact,
        respondent_name: testDispute.respondent_name,
        respondent_contact: testDispute.respondent_contact
      })
      .returning()
      .execute();
    
    disputeId = disputeResult[0].id;

    // Create initial decision
    const decisionResult = await db.insert(decisionsTable)
      .values({
        dispute_id: disputeId,
        decision_number: 'TEST-DEC-2024-0001',
        decision_type: 'granted',
        decision_content: 'Original decision content',
        reasoning: 'Original reasoning',
        decided_by: 'Original Decider',
        decision_date: new Date('2024-01-01')
      })
      .returning()
      .execute();

    decisionId = decisionResult[0].id;
  });

  it('should update decision fields', async () => {
    const updateInput: UpdateDecisionInput = {
      id: decisionId,
      decision_type: 'rejected',
      decision_content: 'Updated decision content',
      reasoning: 'Updated reasoning',
      status: 'final',
      decided_by: 'Updated Decider',
      decision_date: new Date('2024-02-01')
    };

    const result = await updateDecision(updateInput);

    expect(result.id).toEqual(decisionId);
    expect(result.dispute_id).toEqual(disputeId);
    expect(result.decision_type).toEqual('rejected');
    expect(result.decision_content).toEqual('Updated decision content');
    expect(result.reasoning).toEqual('Updated reasoning');
    expect(result.status).toEqual('final');
    expect(result.decided_by).toEqual('Updated Decider');
    expect(result.decision_date).toEqual(new Date('2024-02-01'));
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields', async () => {
    const updateInput: UpdateDecisionInput = {
      id: decisionId,
      status: 'final',
      decision_content: 'Partially updated content'
    };

    const result = await updateDecision(updateInput);

    expect(result.status).toEqual('final');
    expect(result.decision_content).toEqual('Partially updated content');
    // Original values should remain unchanged
    expect(result.decision_type).toEqual('granted');
    expect(result.reasoning).toEqual('Original reasoning');
    expect(result.decided_by).toEqual('Original Decider');
    expect(result.decision_date).toEqual(new Date('2024-01-01'));
  });

  it('should update decision in database', async () => {
    const updateInput: UpdateDecisionInput = {
      id: decisionId,
      status: 'final',
      decision_content: 'Database updated content'
    };

    await updateDecision(updateInput);

    const decisions = await db.select()
      .from(decisionsTable)
      .where(eq(decisionsTable.id, decisionId))
      .execute();

    expect(decisions).toHaveLength(1);
    expect(decisions[0].status).toEqual('final');
    expect(decisions[0].decision_content).toEqual('Database updated content');
    expect(decisions[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update the updated_at timestamp', async () => {
    const beforeUpdate = new Date();
    
    const updateInput: UpdateDecisionInput = {
      id: decisionId,
      decision_content: 'Timestamp test content'
    };

    const result = await updateDecision(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
  });

  it('should throw error for non-existent decision', async () => {
    const updateInput: UpdateDecisionInput = {
      id: 99999,
      decision_content: 'This should fail'
    };

    expect(updateDecision(updateInput)).rejects.toThrow(/Decision with id 99999 not found/i);
  });
});
