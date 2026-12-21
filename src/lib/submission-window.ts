/**
 * The last calendar day is inclusive in Moscow. The platform rejects new
 * submissions from the very next midnight, independently of registration.
 */
export function submissionCutoff(day: string): number {
  const start = Date.parse(day + 'T00:00:00Z');
  if (!Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== day) {
    throw new Error('Invalid submission deadline: ' + day);
  }
  return Date.parse(day + 'T23:59:59.999+03:00') + 1;
}
