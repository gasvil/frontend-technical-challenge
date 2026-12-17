import type { LoadingListener, LoadingState, Unsubscribe } from '../types';

/**
 * Lightweight, framework-agnostic Pub-Sub tracker for concurrent HTTP loading states.
 * Uses reference counting globally and per requestKey to handle overlapping requests safely.
 */
export class LoadingTracker {
  private pendingCount = 0;
  private readonly keyCounts = new Map<string, number>();
  private readonly listeners = new Set<LoadingListener>();
  private snapshot: LoadingState = Object.freeze({
    isLoading: false,
    pendingCount: 0,
    keys: Object.freeze({}),
  });

  public start(requestKey?: string): void {
    this.pendingCount += 1;

    if (requestKey) {
      const current = this.keyCounts.get(requestKey) ?? 0;
      this.keyCounts.set(requestKey, current + 1);
    }

    this.rebuildSnapshot();
    this.notify();
  }

  public end(requestKey?: string): void {
    if (this.pendingCount > 0) {
      this.pendingCount -= 1;
    }

    if (requestKey) {
      const current = this.keyCounts.get(requestKey) ?? 0;
      if (current <= 1) {
        this.keyCounts.delete(requestKey);
      } else {
        this.keyCounts.set(requestKey, current - 1);
      }
    }

    this.rebuildSnapshot();
    this.notify();
  }

  public getState(): LoadingState {
    return this.snapshot;
  }

  public isKeyLoading(requestKey: string): boolean {
    return (this.keyCounts.get(requestKey) ?? 0) > 0;
  }

  public subscribe(listener: LoadingListener): Unsubscribe {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  private rebuildSnapshot(): void {
    const keys: Record<string, boolean> = {};
    for (const [key, count] of this.keyCounts.entries()) {
      if (count > 0) {
        keys[key] = true;
      }
    }

    this.snapshot = Object.freeze({
      isLoading: this.pendingCount > 0,
      pendingCount: this.pendingCount,
      keys: Object.freeze(keys),
    });
  }

  private notify(): void {
    const currentSnapshot = this.snapshot;
    // Iterate over a shallow copy so listeners unsubscribing during notification are safe
    for (const listener of Array.from(this.listeners)) {
      listener(currentSnapshot);
    }
  }
}
