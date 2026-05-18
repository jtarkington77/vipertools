<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { SavedPrompt } from '../_ai/prompt-store';
import { LOAD_KEY, assemblePrompt, loadLibrary, newId, saveLibrary } from '../_ai/prompt-store';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const router = useRouter();

const list = ref<SavedPrompt[]>([]);
const search = ref('');
const filterCat = ref('All');
const sort = ref<'newest' | 'oldest' | 'alpha' | 'recent'>('newest');
const selected = ref<Record<string, boolean>>({});
const msg = ref('');

function refresh() {
  list.value = loadLibrary();
}
onMounted(refresh);

const categories = computed(() => ['All', ...Array.from(new Set(list.value.map(p => p.category || 'General')))]);

const view = computed(() => {
  const q = search.value.trim().toLowerCase();
  let r = list.value.filter((p) => {
    if (filterCat.value !== 'All' && (p.category || 'General') !== filterCat.value) {
      return false;
    }
    if (!q) {
      return true;
    }
    return p.title.toLowerCase().includes(q) || assemblePrompt(p).toLowerCase().includes(q);
  });
  r = [...r];
  if (sort.value === 'newest') {
    r.sort((a, b) => b.createdAt - a.createdAt);
  }
  else if (sort.value === 'oldest') {
    r.sort((a, b) => a.createdAt - b.createdAt);
  }
  else if (sort.value === 'alpha') {
    r.sort((a, b) => a.title.localeCompare(b.title));
  }
  else {
    r.sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
  }
  return r;
});

function preview(p: SavedPrompt) {
  return assemblePrompt(p).slice(0, 100).replace(/\s+/g, ' ');
}
function fmt(ts: number) {
  return ts ? new Date(ts).toLocaleString() : '—';
}

function edit(p: SavedPrompt) {
  localStorage.setItem(LOAD_KEY, p.id);
  router.push('/prompt-builder');
}
function copyFull(p: SavedPrompt) {
  const updated = list.value.map(x => (x.id === p.id ? { ...x, lastUsedAt: Date.now() } : x));
  saveLibrary(updated);
  list.value = updated;
  copy(assemblePrompt(p), { notificationMessage: `"${p.title}" copied` });
}
function del(p: SavedPrompt) {
  const updated = list.value.filter(x => x.id !== p.id);
  saveLibrary(updated);
  list.value = updated;
}
function duplicate(p: SavedPrompt) {
  const now = Date.now();
  const copyp: SavedPrompt = { ...p, id: newId(), title: `${p.title} (copy)`, createdAt: now, updatedAt: now, lastUsedAt: now };
  const updated = [...list.value, copyp];
  saveLibrary(updated);
  list.value = updated;
}

function exportAll() {
  copy(JSON.stringify(list.value, null, 2), { notificationMessage: `${list.value.length} prompts exported (JSON copied)` });
}
function exportSelected() {
  const sel = list.value.filter(p => selected.value[p.id]);
  if (!sel.length) {
    msg.value = 'Select at least one prompt first.';
    return;
  }
  copy(JSON.stringify(sel, null, 2), { notificationMessage: `${sel.length} selected prompts exported` });
}
function downloadAll() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(list.value, null, 2)], { type: 'application/json' }));
  a.download = 'vipertools-prompts.json';
  a.click();
  URL.revokeObjectURL(a.href);
}
function onImport(file: File) {
  if (!file) {
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      const arr: SavedPrompt[] = Array.isArray(data) ? data : [data];
      const byId = new Map(list.value.map(p => [p.id, p]));
      for (const p of arr) {
        if (p && p.id) {
          byId.set(p.id, { ...p, constraints: p.constraints ?? [], examples: p.examples ?? [], variables: p.variables ?? [] });
        }
      }
      const merged = [...byId.values()];
      saveLibrary(merged);
      list.value = merged;
      msg.value = `Imported ${arr.length} prompt(s).`;
    }
    catch (err: any) {
      msg.value = `Import failed: ${err?.message ?? err}`;
    }
  };
  reader.readAsText(file);
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Reads prompts saved by the
      <c-link to="/prompt-builder">
        Prompt Builder
      </c-link>
      (localStorage key <code>vipertools-prompt-library</code>). Nothing leaves your browser.
    </c-alert>

    <c-card>
      <div class="bar">
        <c-input-text v-model:value="search" placeholder="Search title or content…" class="grow" />
        <c-select v-model:value="filterCat" :options="categories.map(c => ({ label: c, value: c }))" class="w" />
        <c-select
          v-model:value="sort" class="w"
          :options="[{ label: 'Newest', value: 'newest' }, { label: 'Oldest', value: 'oldest' }, { label: 'A–Z', value: 'alpha' }, { label: 'Recently used', value: 'recent' }]"
        />
      </div>
      <div class="bar2">
        <span class="count">{{ view.length }} / {{ list.length }} prompt(s)</span>
        <c-button size="small" :disabled="!list.length" @click="exportAll">
          Export all JSON
        </c-button>
        <c-button size="small" :disabled="!list.length" @click="exportSelected">
          Export selected
        </c-button>
        <c-button size="small" :disabled="!list.length" @click="downloadAll">
          Download .json
        </c-button>
      </div>
      <div class="impwrap">
        <c-file-upload title="Import prompts — drop or click to select a .json file" @file-upload="onImport" />
      </div>
      <c-alert v-if="msg" type="info" mt-2>
        {{ msg }}
      </c-alert>
    </c-card>

    <c-card v-if="!list.length" mt-4 class="empty">
      <div class="emoji">
        🗂️
      </div>
      <p>Your prompt library is empty.</p>
      <c-link to="/prompt-builder">
        Create your first prompt in the Prompt Builder →
      </c-link>
    </c-card>

    <c-card v-for="p in view" :key="p.id" mt-3 class="prow">
      <div class="phead">
        <n-checkbox v-model:checked="selected[p.id]" />
        <span class="ptitle">{{ p.title }}</span>
        <span class="pcat">{{ p.category || 'General' }}</span>
      </div>
      <div class="ppreview">
        {{ preview(p) }}{{ assemblePrompt(p).length > 100 ? '…' : '' }}
      </div>
      <div class="pmeta">
        Created {{ fmt(p.createdAt) }} · Modified {{ fmt(p.updatedAt) }} · Used {{ fmt(p.lastUsedAt) }}
      </div>
      <div class="pacts">
        <c-button size="small" @click="edit(p)">
          Edit
        </c-button>
        <c-button size="small" @click="copyFull(p)">
          Copy
        </c-button>
        <c-button size="small" @click="duplicate(p)">
          Duplicate
        </c-button>
        <c-button size="small" variant="text" @click="del(p)">
          Delete
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 980px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; }
.bar .grow { flex: 1; min-width: 200px; }
.bar .w { width: 170px; flex: none; }
.bar2 { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
.count { color: #6f9f9b; font-size: 13px; font-family: 'Courier New', monospace; margin-right: auto; }
.impwrap { margin-top: 12px; }
code { background: #020d0d; padding: 1px 5px; border-radius: 3px; color: #00d4c8; font-family: 'Courier New', monospace; }
.empty { text-align: center; padding: 40px !important; color: #6f9f9b; }
.empty .emoji { font-size: 40px; }
.prow .phead { display: flex; align-items: center; gap: 12px; }
.chk { accent-color: #00d4c8; }
.ptitle { color: #00d4c8; font-weight: 700; flex: 1; }
.pcat { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #6f9f9b; border: 1px solid #0a3a3a; border-radius: 999px; padding: 1px 9px; }
.ppreview { color: #e0f0f0; opacity: 0.85; font-family: 'Courier New', monospace; font-size: 13px; margin-top: 8px; word-break: break-word; }
.pmeta { color: #6f9f9b; font-size: 12px; margin-top: 6px; }
.pacts { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
</style>
