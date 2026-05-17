import { Key } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Password Generator',
  path: '/password-generator',
  description: 'Generate strong random passwords or strengthen a memorable word into a stronger password.',
  keywords: ['password','generator','random','strength','secure','strengthen'],
  component: () => import('./password-generator.vue'),
  icon: Key,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
