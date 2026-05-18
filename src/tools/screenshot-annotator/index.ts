import { Pencil } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Screenshot Annotation Tool',
  path: '/screenshot-annotator',
  description: 'Annotate screenshots with arrows, boxes, text, highlight and blur/redact. Canvas-based, 100% client-side.',
  keywords: ['screenshot', 'annotate', 'image', 'redact', 'blur', 'arrow', 'highlight', 'markup'],
  component: () => import('./screenshot-annotator.vue'),
  icon: Pencil,
  createdAt: new Date('2026-05-18'),
  category: 'Images',
});
