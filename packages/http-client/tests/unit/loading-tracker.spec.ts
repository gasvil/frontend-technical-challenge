import { describe, expect, it, vi } from 'vitest';
import { LoadingTracker } from '../../src/state/loading-tracker';
import type { LoadingState } from '../../src/types';

describe('LoadingTracker', () => {
  it('starts idle with an immutable empty snapshot', () => {
    const tracker = new LoadingTracker();
    const state = tracker.getState();

    expect(state).toEqual({
      isLoading: false,
      pendingCount: 0,
      keys: {},
    });
    expect(Object.isFrozen(state)).toBe(true);
    expect(Object.isFrozen(state.keys)).toBe(true);
  });

  it('tracks overlapping requests with the same and different keys using reference counting', () => {
    const tracker = new LoadingTracker();

    tracker.start('accounts.list');
    tracker.start('accounts.list');
    tracker.start('accounts.detail');

    expect(tracker.getState()).toEqual({
      isLoading: true,
      pendingCount: 3,
      keys: {
        'accounts.list': true,
        'accounts.detail': true,
      },
    });

    tracker.end('accounts.list');
    expect(tracker.isKeyLoading('accounts.list')).toBe(true);
    expect(tracker.getState().pendingCount).toBe(2);

    tracker.end('accounts.list');
    expect(tracker.isKeyLoading('accounts.list')).toBe(false);
    expect(tracker.isKeyLoading('accounts.detail')).toBe(true);

    tracker.end('accounts.detail');
    expect(tracker.getState()).toEqual({
      isLoading: false,
      pendingCount: 0,
      keys: {},
    });
  });

  it('guards against underflow when end is called without a matching start', () => {
    const tracker = new LoadingTracker();
    tracker.end('missing.key');

    expect(tracker.getState()).toEqual({
      isLoading: false,
      pendingCount: 0,
      keys: {},
    });
  });

  it('notifies subscribers on state transitions and supports safe unsubscription', () => {
    const tracker = new LoadingTracker();
    const received: LoadingState[] = [];
    const secondListener = vi.fn();

    let unsubscribeFirst = () => {};
    unsubscribeFirst = tracker.subscribe((state) => {
      received.push(state);
      // Unsubscribe during notification to verify iteration safety
      unsubscribeFirst();
    });
    tracker.subscribe(secondListener);

    tracker.start('transactions.list');
    tracker.end('transactions.list');

    expect(received).toHaveLength(1);
    expect(received[0]?.isLoading).toBe(true);
    expect(secondListener).toHaveBeenCalledTimes(2);
    expect(secondListener).toHaveBeenLastCalledWith({
      isLoading: false,
      pendingCount: 0,
      keys: {},
    });
  });
});
