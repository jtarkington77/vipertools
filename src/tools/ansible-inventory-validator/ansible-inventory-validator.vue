<script setup lang="ts">
import { computed, ref } from 'vue';
import { parse as parseYaml } from 'yaml';

const sample = `[webservers]
web1.example.com
web2.example.com ansible_host=10.0.0.12

[dbservers]
db1.example.com

[production:children]
webservers
dbservers

[production:vars]
ansible_user=deploy`;

const input = ref(sample);

const detected = computed<'yaml' | 'ini' | 'empty'>(() => {
  const t = input.value.trim();
  if (!t) {
    return 'empty';
  }
  if (/^\s*(all|[\w-]+)\s*:\s*$/m.test(t) && /hosts:|children:|vars:/.test(t)) {
    return 'yaml';
  }
  if (/^\s*\[.+\]\s*$/m.test(t)) {
    return 'ini';
  }
  // YAML fallback if it parses as an object
  try {
    const p = parseYaml(t);
    if (p && typeof p === 'object') {
      return 'yaml';
    }
  }
  catch {}
  return 'ini';
});

const HOSTNAME_RE = /^[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?(\.[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?)*$/i;
const IP_RE = /^\d{1,3}(\.\d{1,3}){3}$/;

interface Report {
  ok: boolean
  format: string
  groups: { name: string; hosts: string[]; vars: string[]; children: string[] }[]
  issues: { level: 'error' | 'warning'; msg: string }[]
}

const report = computed<Report>(() => {
  const issues: Report['issues'] = [];
  const groups: Report['groups'] = [];
  const fmt = detected.value;

  if (fmt === 'empty') {
    return { ok: false, format: 'empty', groups, issues };
  }

  const allHosts: string[] = [];

  if (fmt === 'ini') {
    let cur = 'ungrouped';
    let mode: 'hosts' | 'children' | 'vars' = 'hosts';
    const gmap: Record<string, Report['groups'][number]> = {};
    const ensure = (n: string) => (gmap[n] ??= { name: n, hosts: [], vars: [], children: [] });
    ensure(cur);
    input.value.split('\n').forEach((raw, i) => {
      const line = raw.replace(/[#;].*$/, '').trim();
      if (!line) {
        return;
      }
      const sec = line.match(/^\[([^\]]+)\]$/);
      if (sec) {
        const parts = sec[1].split(':');
        cur = parts[0].trim();
        mode = parts[1] === 'children' ? 'children' : parts[1] === 'vars' ? 'vars' : 'hosts';
        ensure(cur);
        return;
      }
      if (mode === 'children') {
        ensure(cur).children.push(line);
      }
      else if (mode === 'vars') {
        ensure(cur).vars.push(line);
        if (!line.includes('=')) {
          issues.push({ level: 'error', msg: `Line ${i + 1}: group var "${line}" is missing "="` });
        }
      }
      else {
        const host = line.split(/\s+/)[0];
        ensure(cur).hosts.push(host);
        allHosts.push(host);
        if (!HOSTNAME_RE.test(host) && !IP_RE.test(host) && !host.includes('[')) {
          issues.push({ level: 'warning', msg: `Line ${i + 1}: "${host}" is not a valid hostname/IP` });
        }
      }
    });
    groups.push(...Object.values(gmap));
  }
  else {
    try {
      const doc = parseYaml(input.value) as any;
      const walk = (name: string, node: any) => {
        const g = { name, hosts: [] as string[], vars: [] as string[], children: [] as string[] };
        if (node && typeof node === 'object') {
          if (node.hosts && typeof node.hosts === 'object') {
            for (const h of Object.keys(node.hosts)) {
              g.hosts.push(h);
              allHosts.push(h);
              if (!HOSTNAME_RE.test(h) && !IP_RE.test(h)) {
                issues.push({ level: 'warning', msg: `Host "${h}" is not a valid hostname/IP` });
              }
            }
          }
          if (node.vars && typeof node.vars === 'object') {
            g.vars = Object.keys(node.vars).map(k => `${k}=${node.vars[k]}`);
          }
          if (node.children && typeof node.children === 'object') {
            g.children = Object.keys(node.children);
            groups.push(g);
            for (const c of Object.keys(node.children)) {
              walk(c, node.children[c]);
            }
            return;
          }
        }
        groups.push(g);
      };
      if (doc && typeof doc === 'object') {
        for (const k of Object.keys(doc)) {
          walk(k, doc[k]);
        }
      }
      else {
        issues.push({ level: 'error', msg: 'YAML did not parse to an inventory object' });
      }
    }
    catch (e: any) {
      issues.push({ level: 'error', msg: `YAML parse error: ${e?.message ?? e}` });
    }
  }

  const seen = new Set<string>();
  for (const h of allHosts) {
    if (seen.has(h)) {
      issues.push({ level: 'warning', msg: `Duplicate host across groups: "${h}"` });
    }
    seen.add(h);
  }

  return { ok: !issues.some(i => i.level === 'error'), format: fmt, groups, issues };
});
</script>

<template>
  <div class="tool">
    <c-card title="Inventory">
      <c-input-text v-model:value="input" multiline rows="12" monospace placeholder="Paste an Ansible inventory (INI or YAML)…" />
      <div class="meta">
        Detected format: <span class="t">{{ report.format }}</span>
      </div>
    </c-card>

    <c-alert v-if="report.format !== 'empty'" :type="report.ok ? 'success' : 'error'" mt-4 :title="report.ok ? 'Inventory looks valid' : 'Inventory has errors'">
      {{ report.issues.length }} issue(s) found.
    </c-alert>

    <c-card v-if="report.issues.length" mt-4 title="Issues">
      <div v-for="(it, i) in report.issues" :key="i" class="iss" :class="it.level">
        <strong>{{ it.level.toUpperCase() }}</strong> — {{ it.msg }}
      </div>
    </c-card>

    <c-card v-if="report.groups.length" mt-4 title="Parsed groups">
      <div v-for="g in report.groups" :key="g.name" class="grp">
        <div class="gname">
          [{{ g.name }}]
        </div>
        <div v-if="g.hosts.length" class="kv">
          <span class="k">hosts:</span> {{ g.hosts.join(', ') }}
        </div>
        <div v-if="g.children.length" class="kv">
          <span class="k">children:</span> {{ g.children.join(', ') }}
        </div>
        <div v-if="g.vars.length" class="kv">
          <span class="k">vars:</span> {{ g.vars.join('  ') }}
        </div>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.meta { color: #6f9f9b; font-size: 13px; margin-top: 8px; }
.meta .t { color: #00d4c8; font-family: 'Courier New', monospace; }
.iss { font-size: 13px; padding: 5px 0; border-bottom: 1px solid #0a2a2a; }
.iss.error { color: #ff5c7c; }
.iss.warning { color: #ffb020; }
.grp { margin-bottom: 14px; }
.gname { color: #00d4c8; font-family: 'Courier New', monospace; font-weight: 700; }
.kv { color: #e0f0f0; font-size: 13px; margin: 3px 0 0 14px; word-break: break-all; }
.kv .k { color: #6f9f9b; }
</style>
