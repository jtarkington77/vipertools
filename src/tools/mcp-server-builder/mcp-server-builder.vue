<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

// ---------- Tab 1: MCP server config builder ----------
const srvName = ref('my-mcp-server');
const srvDesc = ref('Example MCP server');
const srvVersion = ref('0.1.0');
interface Param { name: string; type: string; description: string; required: boolean }
interface ToolDef { name: string; description: string; params: Param[] }
const tools = ref<ToolDef[]>([{ name: 'get_item', description: 'Fetch an item by id', params: [{ name: 'id', type: 'string', description: 'Item id', required: true }] }]);
interface ResDef { uri: string; name: string; description: string; mime: string }
const resources = ref<ResDef[]>([]);
interface PromptArg { name: string; description: string; required: boolean }
interface PromptDef { name: string; description: string; args: PromptArg[] }
const prompts = ref<PromptDef[]>([]);
const TYPES = ['string', 'number', 'integer', 'boolean', 'array', 'object'].map(v => ({ label: v, value: v }));

function addTool() {
  tools.value.push({ name: '', description: '', params: [] });
}
function addParam(t: ToolDef) {
  t.params.push({ name: '', type: 'string', description: '', required: false });
}
function addRes() {
  resources.value.push({ uri: '', name: '', description: '', mime: 'text/plain' });
}
function addPrompt() {
  prompts.value.push({ name: '', description: '', args: [] });
}

const serverConfig = computed(() => {
  const cfg: any = {
    name: srvName.value,
    version: srvVersion.value,
    description: srvDesc.value,
    capabilities: {},
  };
  if (tools.value.length) {
    cfg.capabilities.tools = {};
    cfg.tools = tools.value.filter(t => t.name).map(t => ({
      name: t.name,
      description: t.description,
      inputSchema: {
        type: 'object',
        properties: Object.fromEntries(t.params.filter(p => p.name).map(p => [p.name, { type: p.type, description: p.description }])),
        required: t.params.filter(p => p.name && p.required).map(p => p.name),
      },
    }));
  }
  if (resources.value.length) {
    cfg.capabilities.resources = {};
    cfg.resources = resources.value.filter(r => r.uri).map(r => ({ uri: r.uri, name: r.name, description: r.description, mimeType: r.mime }));
  }
  if (prompts.value.length) {
    cfg.capabilities.prompts = {};
    cfg.prompts = prompts.value.filter(p => p.name).map(p => ({
      name: p.name,
      description: p.description,
      arguments: p.args.filter(a => a.name).map(a => ({ name: a.name, description: a.description, required: a.required })),
    }));
  }
  return JSON.stringify(cfg, null, 2);
});

// ---------- Tab 2: Claude Desktop config ----------
interface KV { k: string; v: string }
interface DesktopServer { id: string; type: 'stdio' | 'sse'; command: string; args: string[]; env: KV[]; url: string }
const dservers = ref<DesktopServer[]>([
  { id: 'filesystem', type: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '/path/to/dir'], env: [], url: '' },
]);
function addDServer() {
  dservers.value.push({ id: 'server', type: 'stdio', command: 'npx', args: [], env: [], url: '' });
}
function rmDServer(i: number) {
  dservers.value.splice(i, 1);
}
function addArg(s: DesktopServer) {
  s.args.push('');
}
function addEnv(s: DesktopServer) {
  s.env.push({ k: '', v: '' });
}

const PRESETS: Record<string, DesktopServer> = {
  Filesystem: { id: 'filesystem', type: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '/path/to/allowed/dir'], env: [], url: '' },
  GitHub: { id: 'github', type: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-github'], env: [{ k: 'GITHUB_PERSONAL_ACCESS_TOKEN', v: '<token>' }], url: '' },
  SQLite: { id: 'sqlite', type: 'stdio', command: 'uvx', args: ['mcp-server-sqlite', '--db-path', '/path/to/db.sqlite'], env: [], url: '' },
  'Brave Search': { id: 'brave-search', type: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-brave-search'], env: [{ k: 'BRAVE_API_KEY', v: '<key>' }], url: '' },
  Puppeteer: { id: 'puppeteer', type: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-puppeteer'], env: [], url: '' },
};
function loadPreset(name: string) {
  dservers.value.push(JSON.parse(JSON.stringify(PRESETS[name])));
}

const desktopConfig = computed(() => {
  const mcpServers: any = {};
  for (const s of dservers.value) {
    if (!s.id) {
      continue;
    }
    if (s.type === 'sse') {
      mcpServers[s.id] = { type: 'sse', url: s.url };
    }
    else {
      const o: any = { command: s.command, args: s.args.filter(a => a !== '') };
      const env = Object.fromEntries(s.env.filter(e => e.k).map(e => [e.k, e.v]));
      if (Object.keys(env).length) {
        o.env = env;
      }
      mcpServers[s.id] = o;
    }
  }
  return JSON.stringify({ mcpServers }, null, 2);
});
function downloadDesktop() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([desktopConfig.value], { type: 'application/json' }));
  a.download = 'claude_desktop_config.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- Tab 3: Inspector ----------
const inspectInput = ref('');
const inspect = computed(() => {
  const t = inspectInput.value.trim();
  if (!t) {
    return null;
  }
  try {
    const j = JSON.parse(t);
    const issues: string[] = [];
    const out: { id: string; detail: string; tools: string[]; resources: string[]; prompts: string[] }[] = [];
    const servers = j.mcpServers ?? j.servers ?? null;
    if (servers && typeof servers === 'object') {
      for (const [id, s] of Object.entries<any>(servers)) {
        const detail = s.url ? `sse → ${s.url}` : `${s.command ?? '?'} ${(s.args ?? []).join(' ')}`;
        if (!s.url && !s.command) {
          issues.push(`Server "${id}" has neither command nor url.`);
        }
        out.push({ id, detail, tools: [], resources: [], prompts: [] });
      }
      return { kind: 'desktop', servers: out, issues };
    }
    // single server definition
    return {
      kind: 'server',
      servers: [{
        id: j.name ?? '(unnamed)',
        detail: `v${j.version ?? '?'} — ${j.description ?? ''}`,
        tools: (j.tools ?? []).map((x: any) => x.name),
        resources: (j.resources ?? []).map((x: any) => x.uri ?? x.name),
        prompts: (j.prompts ?? []).map((x: any) => x.name),
      }],
      issues: j.name ? [] : ['Missing top-level "name".'],
    };
  }
  catch (e: any) {
    return { kind: 'error', error: e?.message ?? String(e), servers: [], issues: [] };
  }
});

const tab = ref('build');
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Configs are assembled and validated in your browser. Nothing is sent anywhere.
    </c-alert>

    <n-tabs v-model:value="tab" type="line" animated>
      <!-- TAB 1 -->
      <n-tab-pane name="build" tab="Server Config Builder">
        <div class="grid2">
          <div>
            <c-card title="Server">
              <c-input-text v-model:value="srvName" label="Name" mb-2 />
              <c-input-text v-model:value="srvDesc" label="Description" mb-2 />
              <c-input-text v-model:value="srvVersion" label="Version" />
            </c-card>

            <c-card mt-3 title="Tools">
              <div v-for="(t, ti) in tools" :key="ti" class="blk">
                <c-input-text v-model:value="t.name" label="Tool name" mb-1 />
                <c-input-text v-model:value="t.description" label="Description" mb-2 />
                <div v-for="(p, pi) in t.params" :key="pi" class="prow">
                  <c-input-text v-model:value="p.name" placeholder="param" class="g" />
                  <c-select v-model:value="p.type" :options="TYPES" class="ty" />
                  <c-input-text v-model:value="p.description" placeholder="description" class="g" />
                  <n-checkbox v-model:checked="p.required">
                    req
                  </n-checkbox>
                </div>
                <c-button size="small" mt-1 @click="addParam(t)">
                  + Param
                </c-button>
              </div>
              <c-button size="small" mt-2 @click="addTool">
                + Add tool
              </c-button>
            </c-card>

            <c-card mt-3 title="Resources">
              <div v-for="(r, ri) in resources" :key="ri" class="blk">
                <c-input-text v-model:value="r.uri" label="URI pattern" mb-1 />
                <c-input-text v-model:value="r.name" label="Name" mb-1 />
                <c-input-text v-model:value="r.description" label="Description" mb-1 />
                <c-input-text v-model:value="r.mime" label="MIME type" />
              </div>
              <c-button size="small" mt-2 @click="addRes">
                + Add resource
              </c-button>
            </c-card>

            <c-card mt-3 title="Prompts">
              <div v-for="(p, pi) in prompts" :key="pi" class="blk">
                <c-input-text v-model:value="p.name" label="Prompt name" mb-1 />
                <c-input-text v-model:value="p.description" label="Description" mb-1 />
                <div v-for="(a, ai) in p.args" :key="ai" class="prow">
                  <c-input-text v-model:value="a.name" placeholder="arg" class="g" />
                  <c-input-text v-model:value="a.description" placeholder="description" class="g" />
                  <n-checkbox v-model:checked="a.required">
                    req
                  </n-checkbox>
                </div>
                <c-button size="small" mt-1 @click="p.args.push({ name: '', description: '', required: false })">
                  + Arg
                </c-button>
              </div>
              <c-button size="small" mt-2 @click="addPrompt">
                + Add prompt
              </c-button>
            </c-card>
          </div>
          <div>
            <c-card class="sticky" title="Generated MCP server config">
              <pre class="out">{{ serverConfig }}</pre>
              <c-button size="small" mt-2 @click="copy(serverConfig, { notificationMessage: 'Server config copied' })">
                Copy JSON
              </c-button>
            </c-card>
          </div>
        </div>
      </n-tab-pane>

      <!-- TAB 2 -->
      <n-tab-pane name="desktop" tab="Claude Desktop Config">
        <c-card>
          <div class="presets">
            <span class="lbl">Add preset:</span>
            <c-button v-for="(_v, name) in PRESETS" :key="name" size="small" @click="loadPreset(name)">
              {{ name }}
            </c-button>
          </div>
        </c-card>
        <div class="grid2" style="margin-top: 14px;">
          <div>
            <c-card v-for="(s, i) in dservers" :key="i" :title="`Server: ${s.id || 'unnamed'}`" :class="{ 'mt-3': i > 0 }">
              <c-input-text v-model:value="s.id" label="Server id" mb-2 />
              <c-select v-model:value="s.type" :options="[{ label: 'stdio', value: 'stdio' }, { label: 'sse', value: 'sse' }]" label="Type" mb-2 />
              <template v-if="s.type === 'sse'">
                <c-input-text v-model:value="s.url" label="URL" placeholder="https://host/sse" />
              </template>
              <template v-else>
                <c-input-text v-model:value="s.command" label="Command" placeholder="npx" mb-2 />
                <div class="lbl">
                  Args
                </div>
                <div v-for="(_a, ai) in s.args" :key="ai" class="arow">
                  <c-input-text v-model:value="s.args[ai]" class="g" />
                  <c-button size="small" variant="text" @click="s.args.splice(ai, 1)">
                    ×
                  </c-button>
                </div>
                <c-button size="small" @click="addArg(s)">
                  + Arg
                </c-button>
                <div class="lbl" mt-2>
                  Env
                </div>
                <div v-for="(e, ei) in s.env" :key="ei" class="arow">
                  <c-input-text v-model:value="e.k" placeholder="KEY" class="g" />
                  <c-input-text v-model:value="e.v" placeholder="value" class="g" />
                  <c-button size="small" variant="text" @click="s.env.splice(ei, 1)">
                    ×
                  </c-button>
                </div>
                <c-button size="small" @click="addEnv(s)">
                  + Env var
                </c-button>
              </template>
              <div mt-2>
                <c-button size="small" variant="text" :disabled="dservers.length === 1" @click="rmDServer(i)">
                  Remove server
                </c-button>
              </div>
            </c-card>
            <c-button mt-3 @click="addDServer">
              + Add server
            </c-button>
          </div>
          <div>
            <c-card class="sticky" title="~/.claude/claude_desktop_config.json">
              <pre class="out">{{ desktopConfig }}</pre>
              <div class="acts">
                <c-button size="small" @click="copy(desktopConfig, { notificationMessage: 'Desktop config copied' })">
                  Copy JSON
                </c-button>
                <c-button size="small" @click="downloadDesktop">
                  Download
                </c-button>
              </div>
            </c-card>
          </div>
        </div>
      </n-tab-pane>

      <!-- TAB 3 -->
      <n-tab-pane name="inspect" tab="MCP Inspector">
        <c-card>
          <c-input-text v-model:value="inspectInput" label="Paste MCP config JSON" multiline :rows="8" monospace />
        </c-card>
        <template v-if="inspect">
          <c-alert v-if="inspect.kind === 'error'" type="error" mt-4 title="Invalid JSON">
            {{ inspect.error }}
          </c-alert>
          <template v-else>
            <c-alert :type="inspect.issues.length ? 'warning' : 'success'" mt-4 :title="inspect.issues.length ? 'Issues found' : `Valid ${inspect.kind} config`">
              <ul v-if="inspect.issues.length" class="iss">
                <li v-for="(x, i) in inspect.issues" :key="i">
                  {{ x }}
                </li>
              </ul>
              <span v-else>No structural issues detected.</span>
            </c-alert>
            <c-card v-for="(s, i) in inspect.servers" :key="i" mt-3 :title="`Server: ${s.id}`">
              <div class="det">
                {{ s.detail }}
              </div>
              <div v-if="s.tools.length" class="kv">
                <span class="k">tools:</span> {{ s.tools.join(', ') }}
              </div>
              <div v-if="s.resources.length" class="kv">
                <span class="k">resources:</span> {{ s.resources.join(', ') }}
              </div>
              <div v-if="s.prompts.length" class="kv">
                <span class="k">prompts:</span> {{ s.prompts.join(', ') }}
              </div>
            </c-card>
          </template>
        </template>
      </n-tab-pane>
    </n-tabs>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1180px; margin: 0 auto; width: 100%; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
@media (max-width: 920px) { .grid2 { grid-template-columns: 1fr; } }
.blk { padding: 10px 0; border-bottom: 1px solid #082b2b; margin-bottom: 8px; }
.prow, .arow { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
.prow .g, .arow .g { flex: 1; }
.prow .ty { width: 120px; flex: none; }
.presets { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.lbl { color: #6f9f9b; font-size: 12px; margin: 6px 0; }
.sticky { position: sticky; top: 12px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 60vh; overflow: auto; }
.acts { display: flex; gap: 10px; margin-top: 10px; }
.iss { margin: 0; padding-left: 18px; }
.det { color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; word-break: break-all; }
.kv { color: #e0f0f0; font-size: 13px; margin-top: 5px; }
.kv .k { color: #6f9f9b; }
</style>
