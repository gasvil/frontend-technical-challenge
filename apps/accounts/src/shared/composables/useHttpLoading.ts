import type { LoadingState } from '@bank-platform/http-client';
import { computed, onUnmounted, readonly, ref } from 'vue';
import { httpClient } from '../http-client';

export function useHttpLoading(requestKey?: string) {
  const state = ref<LoadingState>(httpClient.getLoadingState());

  const unsubscribe = httpClient.subscribe((nextState) => {
    state.value = nextState;
  });

  onUnmounted(() => {
    unsubscribe();
  });

  const isLoading = computed(() =>
    requestKey ? Boolean(state.value.keys[requestKey]) : state.value.isLoading,
  );

  return {
    state: readonly(state),
    isLoading,
  };
}
