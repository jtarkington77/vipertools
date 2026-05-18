import { ListSearch } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Syslog Parser',
  path: '/syslog-parser',
  description: 'Parse RFC 3164 / RFC 5424 syslog into a filterable table with severity stats and an hourly timeline.',
  keywords: ['syslog', 'parser', 'rfc3164', 'rfc5424', 'data', 'severity', 'facility'],
  component: () => import('./syslog-parser.vue'),
  icon: ListSearch,
  createdAt: new Date('2026-05-18'),
  category: 'Data',
});
