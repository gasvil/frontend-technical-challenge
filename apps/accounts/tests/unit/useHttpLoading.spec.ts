import type { LoadingListener, LoadingState } from '@gasvil/http-client';
import { describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent } from 'vue';
import { useHttpLoading } from '../../src/shared/composables/useHttpLoading';
import { httpClient } from '../../src/shared/http-client';

function mountComposable<T>(setupFn: () => T): { result: T; unmount: () => void } {
  let result!: T;
  const host = document.createElement('div');
  const app = createApp(
    defineComponent({
      setup() {
        result = setupFn();
        return () => null;
      },
    }),
  );

  app.mount(host);
  return {
    result,
    unmount: () => app.unmount(),
  };
}

describe('useHttpLoading', () => {
  it('tracks global and keyed loading states reactively and unsubscribes on unmount', () => {
    const listeners = new Set<LoadingListener>();
    const unsubscribeSpies: Array<ReturnType<typeof vi.fn>> = [];

    vi.spyOn(httpClient, 'getLoadingState').mockReturnValue({
      isLoading: false,
      pendingCount: 0,
      keys: {},
    });
    vi.spyOn(httpClient, 'subscribe').mockImplementation((listener) => {
      listeners.add(listener);
      const unsub = vi.fn(() => {
        listeners.delete(listener);
      });
      unsubscribeSpies.push(unsub);
      return unsub;
    });

    const emit = (state: LoadingState) => {
      for (const listener of listeners) {
        listener(state);
      }
    };

    const globalScope = mountComposable(() => useHttpLoading());
    const keyedScope = mountComposable(() => useHttpLoading('accounts.list'));

    expect(globalScope.result.isLoading.value).toBe(false);
    expect(keyedScope.result.isLoading.value).toBe(false);

    emit({
      isLoading: true,
      pendingCount: 1,
      keys: { 'accounts.list': true },
    });

    expect(globalScope.result.isLoading.value).toBe(true);
    expect(globalScope.result.state.value.pendingCount).toBe(1);
    expect(keyedScope.result.isLoading.value).toBe(true);

    // Keyed composable stays false when a different key is loading
    emit({
      isLoading: true,
      pendingCount: 1,
      keys: { 'accounts.detail': true },
    });
    expect(globalScope.result.isLoading.value).toBe(true);
    expect(keyedScope.result.isLoading.value).toBe(false);

    globalScope.unmount();
    keyedScope.unmount();
    expect(unsubscribeSpies[0]).toHaveBeenCalledTimes(1);
    expect(unsubscribeSpies[1]).toHaveBeenCalledTimes(1);
  });
});
