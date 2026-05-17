import { Key } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'WPA Key Strength Checker',
  path: '/wpa-key-strength-checker',
  description: 'Analyze a WiFi password strength entirely client-side.',
  keywords: ['wifi','wpa','password','strength','entropy','passphrase'],
  component: () => import('./wpa-key-strength-checker.vue'),
  icon: Key,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
