import { BrandWindows } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Windows Event Log Parser',
  path: '/windows-event-log-parser',
  description: 'Parse a Windows Event Viewer XML export into a filterable table, expand full events, link to the Event ID reference.',
  keywords: ['windows', 'event log', 'parser', 'evtx', 'xml', 'data', 'dfir', 'event viewer'],
  component: () => import('./windows-event-log-parser.vue'),
  icon: BrandWindows,
  createdAt: new Date('2026-05-18'),
  category: 'Data',
});
