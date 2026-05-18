import { FileText } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Log Parser',
  path: '/log-parser',
  description: 'Auto-detect & parse syslog, Apache/Nginx, auth.log, JSON and generic app logs into a filterable table with stats.',
  keywords: ['log', 'parser', 'syslog', 'nginx', 'apache', 'json', 'data', 'analysis'],
  component: () => import('./log-parser.vue'),
  icon: FileText,
  createdAt: new Date('2026-05-18'),
  category: 'Data',
});
