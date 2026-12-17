import type { LoadingState } from '@bank-platform/http-client';
import { computed, DestroyRef, inject, Injectable, signal, type Signal } from '@angular/core';
import { HTTP_CLIENT } from './http-client.token';

@Injectable({ providedIn: 'root' })
export class HttpLoadingService {
  private readonly httpClient = inject(HTTP_CLIENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly stateSignal = signal<LoadingState>(this.httpClient.getLoadingState());

  public readonly state = this.stateSignal.asReadonly();
  public readonly isLoading = computed(() => this.stateSignal().isLoading);
  public readonly pendingCount = computed(() => this.stateSignal().pendingCount);

  constructor() {
    const unsubscribe = this.httpClient.subscribe((nextState) => {
      this.stateSignal.set(nextState);
    });

    this.destroyRef.onDestroy(unsubscribe);
  }

  public isKeyLoading(requestKey: string): Signal<boolean> {
    return computed(() => Boolean(this.stateSignal().keys[requestKey]));
  }
}
