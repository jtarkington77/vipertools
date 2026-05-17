import { Lock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Cipher Suite Reference',
  path: '/cipher-suite-reference',
  description: 'Searchable TLS cipher suite reference with security ratings.',
  keywords: ['tls','cipher','ssl','security','crypto','reference'],
  component: () => import('./cipher-suite-reference.vue'),
  icon: Lock,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
