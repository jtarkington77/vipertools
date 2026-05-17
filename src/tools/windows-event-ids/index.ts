import { ListSearch } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Windows Event ID Reference',
  path: '/windows-event-ids',
  description: 'Bidirectional Windows Security/System Event ID reference: search by ID or by keyword, with IR significance, a copy-ready PowerShell query and category filtering.',
  keywords: ['windows', 'event', 'id', 'eventid', 'security log', 'dfir', 'siem', 'wazuh', 'cheatsheet', 'memo', 'reference'],
  component: () => import('./windows-event-ids.vue'),
  icon: ListSearch,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
