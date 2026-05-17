import { Fish } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Wireshark Filters Cheatsheet',
  path: '/wireshark-memo',
  description: 'Searchable Wireshark display & capture filter reference with investigation recipes.',
  keywords: ['wireshark', 'cheatsheet', 'memo', 'filter', 'pcap', 'tshark', 'network', 'capture', 'reference'],
  component: () => import('./wireshark-memo.vue'),
  icon: Fish,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
