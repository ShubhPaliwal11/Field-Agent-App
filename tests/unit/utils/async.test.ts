import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TimeoutError, withTimeout } from '../../../src/utils/async';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('withTimeout', () => {
  it('passes through a value that arrives in time', async () => {
    await expect(withTimeout(Promise.resolve('fix'), 1_000)).resolves.toBe('fix');
  });

  it('passes through an error that arrives in time', async () => {
    await expect(withTimeout(Promise.reject(new Error('denied')), 1_000)).rejects.toThrow('denied');
  });

  it('gives up with a TimeoutError when nothing arrives', async () => {
    const never = new Promise<string>(() => {});
    const result = withTimeout(never, 20_000, 'No GPS fix');
    const assertion = expect(result).rejects.toBeInstanceOf(TimeoutError);

    await vi.advanceTimersByTimeAsync(20_000);
    await assertion;
    await expect(result).rejects.toThrow('No GPS fix');
  });

  it('clears its timer once the promise settles', async () => {
    await withTimeout(Promise.resolve(1), 5_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
