import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { formatDate, todayISO } from './dates';
import { errorMessage } from './errors';

describe('dates', () => {
  it('uses the local day, also just after midnight', () => {
    expect(todayISO(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05');
  });

  it('does not shift an API date to another day', () => {
    expect(formatDate('2027-01-05', 'yyyy-MM-dd')).toBe('2027-01-05');
  });
});

describe('errorMessage', () => {
  const failed = (status: number, data: unknown) =>
    new AxiosError('failed', undefined, undefined, undefined, { status, data } as AxiosResponse);

  it('finds the first message in nested field errors', () => {
    expect(errorMessage(failed(400, { muscle_targets: [{}, { muscle: ['Required.'] }] }))).toBe('Required.');
  });

  it('never shows a server error page', () => {
    expect(errorMessage(failed(500, '<html>'))).toMatch(/server had a problem/);
  });

  it('explains rate limits and lost connections', () => {
    expect(errorMessage(failed(429, {}))).toMatch(/wait/);
    expect(errorMessage(new AxiosError('Network Error'))).toMatch(/Cannot reach/);
  });
});
