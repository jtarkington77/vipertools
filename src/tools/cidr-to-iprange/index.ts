import { Router } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'CIDR to IP Range',
  path: '/cidr-to-iprange',
  description: 'Convert CIDR notation to network, first/last host, broadcast and host counts.',
  keywords: ['cidr','ip','range','subnet','network','broadcast'],
  component: () => import('./cidr-to-iprange.vue'),
  icon: Router,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
