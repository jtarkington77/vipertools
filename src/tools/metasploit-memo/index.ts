import { Bug } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Metasploit Cheatsheet',
  path: '/metasploit-memo',
  description: 'Searchable Metasploit Framework reference: msfconsole, msfvenom, sessions, post and Meterpreter.',
  keywords: ['metasploit', 'msf', 'msfconsole', 'msfvenom', 'meterpreter', 'cheatsheet', 'memo', 'pentest', 'reference'],
  component: () => import('./metasploit-memo.vue'),
  icon: Bug,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
