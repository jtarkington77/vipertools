import { Browser } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'HTTP Headers Inspector',
  path: '/http-headers-inspector',
  description: 'Inspect HTTP response headers and flag missing security headers.',
  keywords: ['http','headers','security','hsts','csp','backend'],
  component: () => import('./http-headers-inspector.vue'),
  icon: Browser,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
