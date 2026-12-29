import { expect, it } from 'vitest';
import { loginFailure, retryDiscovery } from './loginFailure';

const failure = (status?: number, code?: string) => ({
  isAxiosError: true, message: 'private diagnostic', code,
  response: status ? { status, data: 'private diagnostic' } : undefined,
});
it.each([408, 502, 503, 504])('limits discovery retries for HTTP %i', status => {
  expect([0,1,2].map(i=>retryDiscovery(i,failure(status)))).toEqual([true,true,false]);
  expect(loginFailure(failure(status),true)).not.toContain('private');
});
it.each([400,401,403,429])('does not retry HTTP %i', status => {
  expect(retryDiscovery(0,failure(status))).toBe(false);
});
it('distinguishes service, connectivity and account problems without disclosing server text',()=>{
  expect(loginFailure(failure(503),true)).toContain('503');
  expect(loginFailure(failure(401),true)).toContain('rejected');
  expect(loginFailure(failure(401),false)).toContain('email');
  expect(loginFailure(failure(undefined,'ERR_NETWORK'),true)).toContain('connection');
  expect(loginFailure(failure(undefined,'ETIMEDOUT'),true)).toContain('too long');
  expect(retryDiscovery(0,failure(undefined,'ERR_NETWORK'))).toBe(true);
  expect(retryDiscovery(0,failure(undefined,'ERR_CANCELED'))).toBe(false);
  expect(loginFailure(new Error('private diagnostic'),true)).not.toContain('private');
});
