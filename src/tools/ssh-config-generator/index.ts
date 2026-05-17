import { Server } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SSH Config Generator',
  path: '/ssh-config-generator',
  description: 'Build an ~/.ssh/config file from multiple host entries with a live preview.',
  keywords: ['ssh', 'config', 'generator', 'hosts', 'proxyjump', 'bastion', 'identityfile'],
  component: () => import('./ssh-config-generator.vue'),
  icon: Server,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
