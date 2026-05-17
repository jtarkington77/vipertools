import { Crosshair } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Nmap Cheatsheet',
  path: '/nmap-memo',
  description: 'Searchable Nmap reference: scan types, host discovery, timing, NSE, evasion and ready-to-run scan recipes.',
  keywords: ['nmap', 'cheatsheet', 'memo', 'port', 'scan', 'nse', 'recon', 'security', 'reference'],
  component: () => import('./nmap-memo.vue'),
  icon: Crosshair,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
