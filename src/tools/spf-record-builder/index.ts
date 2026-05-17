import { Mail } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SPF Record Builder',
  path: '/spf-record-builder',
  description: 'Visually build and validate an SPF TXT record mechanism by mechanism.',
  keywords: ['spf','email','dns','txt','sender','antispam'],
  component: () => import('./spf-record-builder.vue'),
  icon: Mail,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
