import { describe, expect, it } from 'vitest';

import { SUBMISSION_DEADLINE } from '../../src/config/site';
import { submissionCutoff } from '../../src/lib/submission-window';

describe('submissionCutoff', () => {
  it('includes the entire final Moscow day, independently of the visitor time zone', () => {
    expect(submissionCutoff(SUBMISSION_DEADLINE.date)).toBe(Date.parse('2027-01-10T21:00:00Z'));
  });

  it('handles a deadline at year end and refuses an invalid setting', () => {
    expect(submissionCutoff('2027-12-31')).toBe(Date.parse('2028-01-01T00:00:00+03:00'));
    expect(() => submissionCutoff('2027-02-30')).toThrow();
  });
});
