import { Terminal2 } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Claude Code CLI Cheatsheet',
  path: '/claude-code-cli-memo',
  description: 'Searchable reference for the Claude Code CLI: installation, basic commands, file operations, Git integration, MCP, slash commands, flags, and tips & tricks.',
  keywords: ['claude', 'claude code', 'cli', 'anthropic', 'cheatsheet', 'memo', 'mcp', 'slash', 'agent', 'ai', 'reference'],
  component: () => import('./claude-code-cli-memo.vue'),
  icon: Terminal2,
  createdAt: new Date('2026-05-16'),
  category: 'Cheatsheets',
});
