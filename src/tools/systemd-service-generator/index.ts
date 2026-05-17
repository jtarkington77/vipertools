import { Settings } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Systemd Service File Generator',
  path: '/systemd-service-generator',
  description: 'Generate a systemd .service unit file from a form with a live preview.',
  keywords: ['systemd', 'service', 'unit', 'generator', 'daemon', 'linux', 'systemctl'],
  component: () => import('./systemd-service-generator.vue'),
  icon: Settings,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
