import { Server } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Reverse DNS Bulk Lookup',
  path: '/reverse-dns-bulk',
  description: 'Resolve many IPs to PTR hostnames at once using the backend.',
  keywords: ['reverse','dns','ptr','bulk','lookup','backend'],
  component: () => import('./reverse-dns-bulk.vue'),
  icon: Server,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
