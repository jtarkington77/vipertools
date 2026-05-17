import { Activity } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Ping Tool',
  path: '/ping-tool',
  description: 'Ping a host via the network-utils-ws backend (RTT, loss).',
  keywords: ['ping','icmp','latency','rtt','network','backend'],
  component: () => import('./ping-tool.vue'),
  icon: Activity,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
