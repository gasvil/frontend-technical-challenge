import { createApp } from 'vue';
import App from './App.vue';
import './styles.css';

await bootstrap();

async function bootstrap(): Promise<void> {
  if (import.meta.env.DEV) {
    const { createMockWorker } = await import('@bank-platform/mock-api/browser');
    const worker = createMockWorker({ baseUrl: '/api', defaultDelayMs: 350 });
    await worker.start({ onUnhandledRequest: 'bypass' });
  }

  createApp(App).mount('#app');
}
