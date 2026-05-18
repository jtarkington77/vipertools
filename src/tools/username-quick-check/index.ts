import { UserSearch } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Username Quick Check',
  path: '/username-quick-check',
  description: 'Generate profile URLs across 16 major platforms and best-effort presence check (CORS-aware, manual fallback).',
  keywords: ['username', 'quick', 'check', 'osint', 'profile', 'social', 'enumeration'],
  component: () => import('./username-quick-check.vue'),
  icon: UserSearch,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
