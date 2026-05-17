import { Flame } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Firewall Rule Generator',
  path: '/firewall-rule-generator',
  description: 'Build one ruleset and compare it across iptables, nftables, ufw and Windows Firewall.',
  keywords: ['firewall', 'iptables', 'nftables', 'ufw', 'windows', 'rules', 'netsh', 'generator'],
  component: () => import('./firewall-rule-generator.vue'),
  icon: Flame,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
