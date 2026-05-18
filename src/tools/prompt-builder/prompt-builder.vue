<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { SavedPrompt } from '../_ai/prompt-store';
import { LOAD_KEY, assemblePrompt, estimateTokens, loadLibrary, newId, upsertPrompt } from '../_ai/prompt-store';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const id = ref(newId());
const title = ref('');
const category = ref('General');
const system = ref('');
const role = ref('');
const context = ref('');
const task = ref('');
const outputFormat = ref('');
const constraints = ref<string[]>([]);
const constraintInput = ref('');
const examples = ref<{ input: string; output: string }[]>([]);
const variables = ref<{ name: string; value: string }[]>([]);
const createdAt = ref(Date.now());
const savedMsg = ref('');
const loadList = ref<SavedPrompt[]>([]);
const loadSel = ref('');

function addConstraint() {
  const v = constraintInput.value.trim();
  if (v) {
    constraints.value.push(v);
    constraintInput.value = '';
  }
}
function rmConstraint(i: number) {
  constraints.value.splice(i, 1);
}
function addExample() {
  examples.value.push({ input: '', output: '' });
}
function rmExample(i: number) {
  examples.value.splice(i, 1);
}
function addVariable() {
  variables.value.push({ name: '', value: '' });
}
function rmVariable(i: number) {
  variables.value.splice(i, 1);
}

const assembled = computed(() => assemblePrompt({
  system: system.value,
  role: role.value,
  context: context.value,
  task: task.value,
  outputFormat: outputFormat.value,
  constraints: constraints.value,
  examples: examples.value,
  variables: variables.value,
}));

// Highlight {{variable}} placeholders in the preview.
const previewHtml = computed(() => assembled.value
  .replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string))
  .replace(/\{\{\s*([\w.-]+)\s*\}\}/g, '<span class="ph">{{$1}}</span>'));

const tokens = computed(() => estimateTokens(assembled.value));
const ctx = computed(() => [
  { label: 'GPT-4o (128k)', max: 128000 },
  { label: 'Claude (200k)', max: 200000 },
  { label: 'Gemini 1.5 Pro (1M)', max: 1000000 },
]);

function buildObject(): SavedPrompt {
  const now = Date.now();
  return {
    id: id.value,
    title: title.value.trim() || 'Untitled prompt',
    category: category.value.trim() || 'General',
    system: system.value,
    role: role.value,
    context: context.value,
    task: task.value,
    outputFormat: outputFormat.value,
    constraints: [...constraints.value],
    examples: examples.value.map(e => ({ ...e })),
    variables: variables.value.map(v => ({ ...v })),
    createdAt: createdAt.value,
    updatedAt: now,
    lastUsedAt: now,
  };
}

function save() {
  upsertPrompt(buildObject());
  savedMsg.value = `Saved "${title.value.trim() || 'Untitled prompt'}" to your Prompt Library.`;
  refreshLoadList();
  setTimeout(() => (savedMsg.value = ''), 4000);
}

function applyPrompt(p: SavedPrompt) {
  id.value = p.id;
  title.value = p.title;
  category.value = p.category;
  system.value = p.system;
  role.value = p.role;
  context.value = p.context;
  task.value = p.task;
  outputFormat.value = p.outputFormat;
  constraints.value = [...(p.constraints ?? [])];
  examples.value = (p.examples ?? []).map(e => ({ ...e }));
  variables.value = (p.variables ?? []).map(v => ({ ...v }));
  createdAt.value = p.createdAt ?? Date.now();
}

function refreshLoadList() {
  loadList.value = loadLibrary();
}
function loadSelected() {
  const p = loadList.value.find(x => x.id === loadSel.value);
  if (p) {
    applyPrompt(p);
  }
}

function reset() {
  id.value = newId();
  title.value = '';
  category.value = 'General';
  system.value = role.value = context.value = task.value = outputFormat.value = '';
  constraints.value = [];
  examples.value = [];
  variables.value = [];
  createdAt.value = Date.now();
  loadSel.value = '';
}

function exportJson() {
  copy(JSON.stringify(buildObject(), null, 2), { notificationMessage: 'Prompt JSON copied' });
}
function exportText() {
  copy(assembled.value, { notificationMessage: 'Prompt text copied' });
}

onMounted(() => {
  refreshLoadList();
  // Hand-off from Prompt Library "Edit"
  try {
    const lid = localStorage.getItem(LOAD_KEY);
    if (lid) {
      localStorage.removeItem(LOAD_KEY);
      const p = loadLibrary().find(x => x.id === lid);
      if (p) {
        applyPrompt(p);
      }
    }
  }
  catch { /* ignore */ }
});
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Everything stays in your browser. Saved prompts are stored in localStorage and shared with the
      <c-link to="/prompt-library">
        Prompt Library
      </c-link>.
    </c-alert>

    <div class="grid2">
      <div class="col">
        <c-card title="Meta">
          <c-input-text v-model:value="title" label="Title" placeholder="My prompt" mb-2 />
          <c-input-text v-model:value="category" label="Category tag" placeholder="General" />
          <div v-if="loadList.length" class="loadrow">
            <c-select v-model:value="loadSel" :options="loadList.map(p => ({ label: p.title, value: p.id }))" placeholder="Load saved prompt…" class="grow" />
            <c-button size="small" :disabled="!loadSel" @click="loadSelected">
              Load
            </c-button>
          </div>
        </c-card>

        <c-card mt-3 title="System prompt">
          <c-input-text v-model:value="system" multiline :rows="5" placeholder="High-level system instructions…" />
        </c-card>
        <c-card mt-3 title="Role / Persona">
          <c-input-text v-model:value="role" placeholder="You are a senior security engineer…" />
        </c-card>
        <c-card mt-3 title="Context">
          <c-input-text v-model:value="context" multiline :rows="3" placeholder="Background the model needs…" />
        </c-card>
        <c-card mt-3 title="Task / Instructions">
          <c-input-text v-model:value="task" multiline :rows="5" placeholder="What the model should do…" />
        </c-card>
        <c-card mt-3 title="Output format">
          <c-input-text v-model:value="outputFormat" multiline :rows="3" placeholder="e.g. Return strict JSON: { ... }" />
        </c-card>

        <c-card mt-3 title="Constraints / Rules">
          <div class="addrow">
            <c-input-text v-model:value="constraintInput" placeholder="Add a rule, then Enter" class="grow" @keyup.enter="addConstraint" />
            <c-button size="small" @click="addConstraint">
              Add
            </c-button>
          </div>
          <div class="tags">
            <span v-for="(c, i) in constraints" :key="i" class="tag">{{ c }} <button @click="rmConstraint(i)">×</button></span>
          </div>
        </c-card>

        <c-card mt-3 title="Examples">
          <div v-for="(e, i) in examples" :key="i" class="ex">
            <c-input-text v-model:value="e.input" :label="`Example ${i + 1} input`" multiline :rows="2" mb-1 />
            <c-input-text v-model:value="e.output" :label="`Example ${i + 1} output`" multiline :rows="2" />
            <c-button size="small" variant="text" @click="rmExample(i)">
              Remove example
            </c-button>
          </div>
          <c-button size="small" @click="addExample">
            + Add example
          </c-button>
        </c-card>

        <c-card mt-3 title="Variables ({{name}})">
          <div v-for="(v, i) in variables" :key="i" class="varrow">
            <c-input-text v-model:value="v.name" placeholder="name" class="grow" />
            <c-input-text v-model:value="v.value" placeholder="default value (optional)" class="grow" />
            <c-button size="small" variant="text" @click="rmVariable(i)">
              ×
            </c-button>
          </div>
          <c-button size="small" @click="addVariable">
            + Add variable
          </c-button>
        </c-card>
      </div>

      <div class="col">
        <c-card class="sticky" title="Live preview">
          <div class="tokbar">
            <span>~<b>{{ tokens.toLocaleString() }}</b> tokens</span>
            <span v-for="c in ctx" :key="c.label" class="ctx">
              {{ c.label }}: {{ ((tokens / c.max) * 100).toFixed(2) }}%
            </span>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <pre class="preview" v-html="previewHtml || '(empty — fill in the sections)'" />
          <div class="acts">
            <c-button size="small" @click="exportText">
              Copy prompt
            </c-button>
            <c-button size="small" @click="exportJson">
              Export JSON
            </c-button>
            <c-button size="small" @click="save">
              Save to library
            </c-button>
            <c-button size="small" variant="text" @click="reset">
              Clear / reset
            </c-button>
          </div>
          <c-alert v-if="savedMsg" type="success" mt-3>
            {{ savedMsg }} <c-link to="/prompt-library">
              Open Library →
            </c-link>
          </c-alert>
        </c-card>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1180px; margin: 0 auto; width: 100%; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media (max-width: 920px) { .grid2 { grid-template-columns: 1fr; } }
.loadrow, .addrow, .varrow { display: flex; gap: 10px; align-items: flex-end; margin-top: 10px; }
.grow { flex: 1; }
.tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.tag { background: rgba(0, 212, 200, 0.12); border: 1px solid #0a3a3a; color: #00d4c8; padding: 3px 10px; border-radius: 4px; font-family: 'Courier New', monospace; font-size: 13px; }
.tag button { background: none; border: none; color: #ff5c7c; cursor: pointer; }
.ex { padding: 8px 0; border-bottom: 1px solid #082b2b; margin-bottom: 8px; }
.sticky { position: sticky; top: 12px; }
.tokbar { display: flex; flex-wrap: wrap; gap: 14px; color: #6f9f9b; font-size: 12px; font-family: 'Courier New', monospace; margin-bottom: 10px; }
.tokbar b { color: #00d4c8; }
.preview { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #e0f0f0; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-word; max-height: 60vh; overflow: auto; margin: 0; }
.preview :deep(.ph) { color: #041a1a; background: #00d4c8; border-radius: 3px; padding: 0 4px; }
.acts { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
</style>
