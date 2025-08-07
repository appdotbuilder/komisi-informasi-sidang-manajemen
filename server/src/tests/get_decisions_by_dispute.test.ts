
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { disputesTable, decisionsTable } from '../db/schema';
import { type CreateDisputeInput, type CreateDecisionInput } from '../schema';
import { getDecisionsByDispute } from '../handlers/get_decisions_by_dispute';

// Test data
const testDispute: CreateDisputeInput = {
  title: 'Test Dispute for Decisions',
  description: 'A dispute for testing decision retrieval',
  applicant_name: 'John Doe',
  applicant_contact: 'john@example.com',
  respondent_name: 'Jane Smith',
  respondent_contact: 'jane@example.com'
};

const createTestDecision = (disputeId: number, decisionNumber: string, daysAgo: number = 0): CreateDecisionInput => {
  const decisionDate = new Date();
  decisionDate.setDate(decisionDate.getDate() - daysAgo);
  
  return {
    dispute_id: disputeId,
    decision_type: 'granted',
    decision_content: `Decision content for ${decisionNumber}`,
    reasoning: `Reasoning for ${decisionNumber}`,
    decided_by: 'Judge Smith',
    decision_date: decisionDate
  };
};

describe('getDecisionsByDispute', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when dispute has no decisions', async () => {
    // Create dispute without decisions
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        ...testDispute
      })
      .returning()
      .execute();

    const results = await getDecisionsByDispute(disputeResult[0].id);

    expect(results).toHaveLength(0);
  });

  it('should return decisions for specific dispute', async () => {
    // Create disputes
    const dispute1Result = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        ...testDispute
      })
      .returning()
      .execute();

    const dispute2Result = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-002',
        title: 'Another Dispute',
        description: 'Another dispute for testing',
        applicant_name: 'Bob Wilson',
        applicant_contact: 'bob@example.com',
        respondent_name: 'Alice Brown',
        respondent_contact: 'alice@example.com'
      })
      .returning()
      .execute();

    // Create decisions for both disputes with different dates to ensure consistent ordering
    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-001',
        ...createTestDecision(dispute1Result[0].id, 'DEC-001', 1) // 1 day ago (newer)
      })
      .execute();

    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-002',
        ...createTestDecision(dispute1Result[0].id, 'DEC-002', 2) // 2 days ago (older)
      })
      .execute();

    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-003',
        ...createTestDecision(dispute2Result[0].id, 'DEC-003', 0) // for different dispute
      })
      .execute();

    const results = await getDecisionsByDispute(dispute1Result[0].id);

    expect(results).toHaveLength(2);
    // Should be ordered by decision_date descending (newest first)
    expect(results[0].decision_number).toEqual('DEC-001');
    expect(results[1].decision_number).toEqual('DEC-002');
    expect(results[0].dispute_id).toEqual(dispute1Result[0].id);
    expect(results[1].dispute_id).toEqual(dispute1Result[0].id);
  });

  it('should order decisions by decision_date descending', async () => {
    // Create dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        ...testDispute
      })
      .returning()
      .execute();

    // Create decisions with different dates
    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-OLD',
        ...createTestDecision(disputeResult[0].id, 'DEC-OLD', 5) // 5 days ago
      })
      .execute();

    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-NEW',
        ...createTestDecision(disputeResult[0].id, 'DEC-NEW', 1) // 1 day ago
      })
      .execute();

    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-NEWEST',
        ...createTestDecision(disputeResult[0].id, 'DEC-NEWEST', 0) // today
      })
      .execute();

    const results = await getDecisionsByDispute(disputeResult[0].id);

    expect(results).toHaveLength(3);
    // Should be ordered by decision_date descending (newest first)
    expect(results[0].decision_number).toEqual('DEC-NEWEST');
    expect(results[1].decision_number).toEqual('DEC-NEW');
    expect(results[2].decision_number).toEqual('DEC-OLD');

    // Verify dates are in descending order
    expect(results[0].decision_date >= results[1].decision_date).toBe(true);
    expect(results[1].decision_date >= results[2].decision_date).toBe(true);
  });

  it('should return decisions with all expected fields', async () => {
    // Create dispute
    const disputeResult = await db.insert(disputesTable)
      .values({
        case_number: 'CASE-001',
        ...testDispute
      })
      .returning()
      .execute();

    // Create decision
    const decisionInput = createTestDecision(disputeResult[0].id, 'DEC-001');
    await db.insert(decisionsTable)
      .values({
        decision_number: 'DEC-001',
        ...decisionInput
      })
      .execute();

    const results = await getDecisionsByDispute(disputeResult[0].id);

    expect(results).toHaveLength(1);
    const decision = results[0];

    expect(decision.id).toBeDefined();
    expect(decision.dispute_id).toEqual(disputeResult[0].id);
    expect(decision.decision_number).toEqual('DEC-001');
    expect(decision.decision_type).toEqual('granted');
    expect(decision.decision_content).toEqual('Decision content for DEC-001');
    expect(decision.reasoning).toEqual('Reasoning for DEC-001');
    expect(decision.status).toEqual('draft'); // default value
    expect(decision.decided_by).toEqual('Judge Smith');
    expect(decision.decision_date).toBeInstanceOf(Date);
    expect(decision.created_at).toBeInstanceOf(Date);
    expect(decision.updated_at).toBeInstanceOf(Date);
  });
});
