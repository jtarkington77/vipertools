import { Route } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Traceroute Tool',
  path: '/traceroute-tool',
  description: 'Trace the network path to a host hop by hop via the backend.',
  keywords: ['traceroute','hops','path','latency','network','backend'],
  component: () => import('./traceroute-tool.vue'),
  icon: Route,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
