import { ShieldLock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Sudoers File Validator',
  path: '/sudoers-validator',
  description: 'Check sudoers syntax line by line and flag dangerous privilege patterns.',
  keywords: ['sudoers', 'sudo', 'validator', 'visudo', 'security', 'linux', 'privilege'],
  component: () => import('./sudoers-validator.vue'),
  icon: ShieldLock,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
