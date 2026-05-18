import { Braces } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Hex Viewer',
  path: '/hex-viewer',
  description: 'Classic offset / hex / ASCII file viewer with search and entropy estimate, fully client-side.',
  keywords: ['hex', 'viewer', 'editor', 'dump', 'forensic', 'binary', 'entropy'],
  component: () => import('./hex-viewer.vue'),
  icon: Braces,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
