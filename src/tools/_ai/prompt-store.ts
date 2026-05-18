// Shared prompt-library store used by both Prompt Builder and Prompt Library.
// 100% client-side — localStorage only, namespaced 'vipertools-*'.

export interface PromptExample { input: string; output: string }
export interface PromptVariable { name: string; value: string }

export interface SavedPrompt {
  id: string
  title: string
  category: string
  system: string
  role: string
  context: string
  task: string
  outputFormat: string
  constraints: string[]
  examples: PromptExample[]
  variables: PromptVariable[]
  createdAt: number
  updatedAt: number
  lastUsedAt: number
}

export const LIBRARY_KEY = 'vipertools-prompt-library';
// transient hand-off so Prompt Library "Edit" can open an item in Prompt Builder
export const LOAD_KEY = 'vipertools-prompt-load';

export function loadLibrary(): SavedPrompt[] {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) {
      return [];
    }
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  }
  catch {
    return [];
  }
}

export function saveLibrary(list: SavedPrompt[]) {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(list));
}

export function upsertPrompt(p: SavedPrompt): SavedPrompt[] {
  const list = loadLibrary();
  const i = list.findIndex(x => x.id === p.id);
  if (i >= 0) {
    list[i] = p;
  }
  else {
    list.push(p);
  }
  saveLibrary(list);
  return list;
}

export function newId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function assemblePrompt(p: Pick<SavedPrompt, 'system' | 'role' | 'context' | 'task' | 'outputFormat' | 'constraints' | 'examples' | 'variables'>): string {
  const parts: string[] = [];
  if (p.system.trim()) {
    parts.push(`# System\n${p.system.trim()}`);
  }
  if (p.role.trim()) {
    parts.push(`# Role / Persona\n${p.role.trim()}`);
  }
  if (p.context.trim()) {
    parts.push(`# Context\n${p.context.trim()}`);
  }
  if (p.task.trim()) {
    parts.push(`# Task / Instructions\n${p.task.trim()}`);
  }
  if (p.outputFormat.trim()) {
    parts.push(`# Output Format\n${p.outputFormat.trim()}`);
  }
  const cons = p.constraints.filter(c => c.trim());
  if (cons.length) {
    parts.push(`# Constraints / Rules\n${cons.map(c => `- ${c}`).join('\n')}`);
  }
  const ex = p.examples.filter(e => e.input.trim() || e.output.trim());
  if (ex.length) {
    parts.push(`# Examples\n${ex.map((e, i) => `## Example ${i + 1}\nInput:\n${e.input}\n\nOutput:\n${e.output}`).join('\n\n')}`);
  }
  const vars = p.variables.filter(v => v.name.trim());
  if (vars.length) {
    parts.push(`# Variables\n${vars.map(v => `- {{${v.name}}}${v.value ? ` = ${v.value}` : ''}`).join('\n')}`);
  }
  return parts.join('\n\n');
}

// Rough word-based token estimate (1 token ≈ 0.75 words, blended with chars/4).
export function estimateTokens(text: string): number {
  if (!text) {
    return 0;
  }
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const byWords = Math.ceil(words / 0.75);
  const byChars = Math.ceil(text.length / 4);
  return Math.round((byWords + byChars) / 2);
}
