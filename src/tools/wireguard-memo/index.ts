import { ShieldLock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'WireGuard Cheatsheet',
  path: '/wireguard-memo',
  description: 'Searchable WireGuard reference: install, config, keys, routing and common VPN topologies.',
  keywords: ['wireguard', 'wg', 'cheatsheet', 'memo', 'vpn', 'tunnel', 'wg-quick', 'reference'],
  component: () => import('./wireguard-memo.vue'),
  icon: ShieldLock,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
