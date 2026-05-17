import { Calculator } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Password Entropy Calculator',
  path: '/entropy-calculator',
  description: 'Calculate password entropy, crack times and detect weak patterns.',
  keywords: ['entropy','password','strength','bits','crack','bruteforce'],
  component: () => import('./entropy-calculator.vue'),
  icon: Calculator,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
