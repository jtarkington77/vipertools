<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

interface Term { op: string; value: string; neg: boolean }
const OPS = ['site', 'inurl', 'intitle', 'intext', 'filetype', 'ext', 'cache', 'link', 'related', 'info', 'define', 'numrange', 'exact phrase', 'raw'];
const opOpts = OPS.map(o => ({ label: o, value: o }));

const terms = ref<Term[]>([{ op: 'site', value: '', neg: false }]);
function add() {
  terms.value.push({ op: 'inurl', value: '', neg: false });
}
function rm(i: number) {
  terms.value.splice(i, 1);
}

function render(t: Term): string {
  const v = t.value.trim();
  if (!v) {
    return '';
  }
  let s: string;
  if (t.op === 'exact phrase') {
    s = `"${v}"`;
  }
  else if (t.op === 'raw') {
    s = v;
  }
  else {
    s = `${t.op}:${/\s/.test(v) ? `"${v}"` : v}`;
  }
  return (t.neg ? '-' : '') + s;
}
const query = computed(() => terms.value.map(render).filter(Boolean).join(' '));

const PRESETS: Record<string, Term[]> = {
  'Login pages': [{ op: 'site', value: 'example.com', neg: false }, { op: 'inurl', value: 'login', neg: false }],
  'Exposed files': [{ op: 'filetype', value: 'pdf', neg: false }, { op: 'raw', value: 'confidential', neg: false }],
  'Config files': [{ op: 'ext', value: 'env', neg: false }, { op: 'raw', value: 'OR', neg: false }, { op: 'ext', value: 'config', neg: false }],
  'Admin panels': [{ op: 'inurl', value: 'admin', neg: false }, { op: 'intitle', value: 'login', neg: false }],
  'Error pages': [{ op: 'intext', value: 'SQL syntax', neg: false }, { op: 'site', value: 'example.com', neg: false }],
  'Directory listing': [{ op: 'intitle', value: 'index of', neg: false }, { op: 'site', value: 'example.com', neg: false }],
  'Camera feeds': [{ op: 'inurl', value: '/view/index.shtml', neg: false }],
  'Backup files': [{ op: 'ext', value: 'bak', neg: false }, { op: 'raw', value: 'OR', neg: false }, { op: 'ext', value: 'old', neg: false }, { op: 'inurl', value: 'backup', neg: false }],
};
function loadPreset(name: string) {
  terms.value = PRESETS[name].map(t => ({ ...t }));
}

const saved = useStorage<Record<string, string>>('vipertools-dork-templates', {});
const saveName = ref('');
function saveTpl() {
  if (saveName.value.trim() && query.value) {
    saved.value = { ...saved.value, [saveName.value.trim()]: query.value };
    saveName.value = '';
  }
}
function loadTpl(q: string) {
  terms.value = [{ op: 'raw', value: q, neg: false }];
}
function delTpl(n: string) {
  const c = { ...saved.value };
  delete c[n];
  saved.value = c;
}

const eng = (base: string) => `${base}${encodeURIComponent(query.value)}`;
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      The query is built locally. Search engines open in a new tab only when you click.
    </c-alert>

    <c-card title="Operators">
      <div v-for="(t, i) in terms" :key="i" class="trow">
        <c-select v-model:value="t.op" :options="opOpts" class="op" />
        <c-input-text v-model:value="t.value" :placeholder="t.op === 'exact phrase' ? 'exact phrase' : t.op === 'raw' ? 'raw text / OR / AND' : 'value'" class="grow" />
        <n-checkbox v-model:checked="t.neg">
          exclude
        </n-checkbox>
        <c-button size="small" variant="text" :disabled="terms.length === 1" @click="rm(i)">
          ✕
        </c-button>
      </div>
      <c-button size="small" mt-2 @click="add">
        + Add operator
      </c-button>
      <div class="presets">
        <span class="lbl">Presets:</span>
        <c-button v-for="(_v, name) in PRESETS" :key="name" size="small" @click="loadPreset(name)">
          {{ name }}
        </c-button>
      </div>
    </c-card>

    <c-card mt-3 title="Query">
      <pre class="out">{{ query || '(empty)' }}</pre>
      <div class="acts">
        <c-button size="small" :disabled="!query" @click="copy(query, { notificationMessage: 'Query copied' })">
          Copy
        </c-button>
        <c-link v-if="query" :href="eng('https://www.google.com/search?q=')" target="_blank">
          Google ↗
        </c-link>
        <c-link v-if="query" :href="eng('https://www.bing.com/search?q=')" target="_blank">
          Bing ↗
        </c-link>
        <c-link v-if="query" :href="eng('https://duckduckgo.com/?q=')" target="_blank">
          DuckDuckGo ↗
        </c-link>
      </div>
    </c-card>

    <c-card mt-3 title="Saved templates">
      <div class="saverow">
        <c-input-text v-model:value="saveName" placeholder="template name" class="grow" />
        <c-button size="small" :disabled="!saveName.trim() || !query" @click="saveTpl">
          Save current
        </c-button>
      </div>
      <div v-if="!Object.keys(saved).length" class="muted" mt-2>
        No saved templates yet.
      </div>
      <div v-for="(q, n) in saved" :key="n" class="tpl">
        <span class="tn">{{ n }}</span>
        <code class="tq">{{ q }}</code>
        <c-button size="small" variant="text" @click="loadTpl(q)">
          Load
        </c-button>
        <c-button size="small" variant="text" @click="delTpl(n)">
          Delete
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.trow { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.trow .op { width: 150px; flex: none; }
.trow .grow { flex: 1; }
.presets { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.presets .lbl { color: #6f9f9b; font-size: 13px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 14px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.acts { display: flex; gap: 16px; align-items: center; margin-top: 10px; flex-wrap: wrap; }
.saverow { display: flex; gap: 10px; align-items: flex-end; }
.saverow .grow { flex: 1; }
.muted { color: #6f9f9b; }
.tpl { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px solid #082b2b; }
.tn { width: 140px; flex: none; color: #00d4c8; font-family: 'Courier New', monospace; }
.tq { flex: 1; color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; }
</style>
