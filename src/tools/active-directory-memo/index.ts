import { Sitemap } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Active Directory Cheatsheet',
  path: '/active-directory-memo',
  description: 'Searchable AD reference: PowerShell AD module, LDAP, GPO, recon and troubleshooting.',
  keywords: ['active directory', 'ad', 'cheatsheet', 'memo', 'powershell', 'ldap', 'gpo', 'domain', 'reference'],
  component: () => import('./active-directory-memo.vue'),
  icon: Sitemap,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
