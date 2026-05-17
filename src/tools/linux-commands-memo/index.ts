import { Terminal } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Linux Commands Cheatsheet',
  path: '/linux-commands-memo',
  description: 'Multi-distro Linux command reference (Arch, Debian/Ubuntu, RHEL/Fedora, Kali) with Bash/Fish, searchable.',
  keywords: ['linux', 'commands', 'cheatsheet', 'memo', 'bash', 'fish', 'pacman', 'apt', 'dnf', 'distro', 'reference'],
  component: () => import('./linux-commands-memo.vue'),
  icon: Terminal,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
