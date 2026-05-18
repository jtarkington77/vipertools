import { Clock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Timestamp Decoder',
  path: '/timestamp-decoder',
  description: 'Auto-detect & decode forensic timestamps (Unix, Windows FILETIME, Mac/HFS+, OLE, .NET ticks, UUIDv1, ISO).',
  keywords: ['timestamp', 'decoder', 'epoch', 'filetime', 'forensic', 'unix', 'datetime', 'ticks'],
  component: () => import('./timestamp-decoder.vue'),
  icon: Clock,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
