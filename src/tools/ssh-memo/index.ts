import { Terminal2 } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SSH Cheatsheet',
  path: '/ssh-memo',
  description: 'Searchable SSH reference: connections, keys, config, tunneling, SCP/SFTP, hardening and one-liners.',
  keywords: ['ssh', 'cheatsheet', 'memo', 'scp', 'sftp', 'tunnel', 'proxyjump', 'keygen', 'reference'],
  component: () => import('./ssh-memo.vue'),
  icon: Terminal2,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
