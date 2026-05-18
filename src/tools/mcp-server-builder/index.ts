import { Plug } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'MCP Server Builder',
  path: '/mcp-server-builder',
  description: 'Build MCP server configs, assemble a Claude Desktop config (with presets), and inspect/validate existing MCP JSON.',
  keywords: ['mcp', 'model context protocol', 'ai', 'claude', 'server', 'builder', 'config', 'inspector'],
  component: () => import('./mcp-server-builder.vue'),
  icon: Plug,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
