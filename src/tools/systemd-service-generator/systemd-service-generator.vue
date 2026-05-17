<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const description = ref('My application service');
const execStart = ref('/usr/local/bin/myapp --serve');
const user = ref('myapp');
const group = ref('');
const workingDir = ref('/opt/myapp');
const type = ref('simple');
const restart = ref('on-failure');
const restartSec = ref('5');
const stdout = ref('journal');
const stderr = ref('journal');
const after = ref('network-online.target');
const wants = ref('network-online.target');
const requires = ref('');
const wantedBy = ref('multi-user.target');
const envVars = ref<{ k: string; v: string }[]>([{ k: 'NODE_ENV', v: 'production' }]);

const typeOpts = ['simple', 'forking', 'oneshot', 'notify', 'exec', 'dbus'].map(v => ({ label: v, value: v }));
const restartOpts = ['no', 'always', 'on-success', 'on-failure', 'on-abnormal', 'on-abort'].map(v => ({ label: v, value: v }));
const ioOpts = ['journal', 'inherit', 'null', 'tty', 'syslog'].map(v => ({ label: v, value: v }));

function addEnv() {
  envVars.value.push({ k: '', v: '' });
}
function removeEnv(i: number) {
  envVars.value.splice(i, 1);
}

const presets: Record<string, () => void> = {
  'Web server': () => { description.value = 'Web server'; execStart.value = '/usr/local/bin/server'; type.value = 'simple'; restart.value = 'always'; },
  'Python app': () => { description.value = 'Python application'; execStart.value = '/opt/app/.venv/bin/python -m app'; workingDir.value = '/opt/app'; type.value = 'simple'; restart.value = 'on-failure'; },
  'Node app': () => { description.value = 'Node application'; execStart.value = '/usr/bin/node /opt/app/index.js'; workingDir.value = '/opt/app'; type.value = 'simple'; restart.value = 'always'; envVars.value = [{ k: 'NODE_ENV', v: 'production' }]; },
  'Docker container': () => { description.value = 'Docker container service'; execStart.value = '/usr/bin/docker run --rm --name myapp myimage:latest'; type.value = 'simple'; restart.value = 'always'; },
};

const output = computed(() => {
  const u: string[] = ['[Unit]', `Description=${description.value}`];
  if (after.value.trim()) {
    u.push(`After=${after.value.trim()}`);
  }
  if (wants.value.trim()) {
    u.push(`Wants=${wants.value.trim()}`);
  }
  if (requires.value.trim()) {
    u.push(`Requires=${requires.value.trim()}`);
  }

  const s: string[] = ['', '[Service]', `Type=${type.value}`, `ExecStart=${execStart.value}`];
  if (user.value.trim()) {
    s.push(`User=${user.value.trim()}`);
  }
  if (group.value.trim()) {
    s.push(`Group=${group.value.trim()}`);
  }
  if (workingDir.value.trim()) {
    s.push(`WorkingDirectory=${workingDir.value.trim()}`);
  }
  if (restart.value !== 'no') {
    s.push(`Restart=${restart.value}`);
    if (restartSec.value.trim()) {
      s.push(`RestartSec=${restartSec.value.trim()}`);
    }
  }
  s.push(`StandardOutput=${stdout.value}`, `StandardError=${stderr.value}`);
  for (const e of envVars.value) {
    if (e.k.trim()) {
      s.push(`Environment="${e.k.trim()}=${e.v}"`);
    }
  }

  const i: string[] = ['', '[Install]', `WantedBy=${wantedBy.value || 'multi-user.target'}`];
  return [...u, ...s, ...i].join('\n') + '\n';
});

function download() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([output.value], { type: 'text/plain' }));
  a.download = 'myapp.service';
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="presets">
        <span class="lbl">Preset:</span>
        <c-button v-for="(_fn, name) in presets" :key="name" size="small" @click="presets[name]()">
          {{ name }}
        </c-button>
      </div>
    </c-card>

    <c-card mt-3 title="Unit">
      <div class="grid">
        <c-input-text v-model:value="description" label="Description" />
        <c-input-text v-model:value="after" label="After" placeholder="network-online.target" />
        <c-input-text v-model:value="wants" label="Wants" placeholder="network-online.target" />
        <c-input-text v-model:value="requires" label="Requires" placeholder="postgresql.service" />
      </div>
    </c-card>

    <c-card mt-3 title="Service">
      <div class="grid">
        <c-input-text v-model:value="execStart" label="ExecStart" />
        <c-select v-model:value="type" :options="typeOpts" label="Type" />
        <c-input-text v-model:value="user" label="User" />
        <c-input-text v-model:value="group" label="Group" />
        <c-input-text v-model:value="workingDir" label="WorkingDirectory" />
        <c-select v-model:value="restart" :options="restartOpts" label="Restart" />
        <c-input-text v-model:value="restartSec" label="RestartSec" />
        <c-select v-model:value="stdout" :options="ioOpts" label="StandardOutput" />
        <c-select v-model:value="stderr" :options="ioOpts" label="StandardError" />
      </div>
      <div class="env">
        <div class="lbl">
          Environment variables
        </div>
        <div v-for="(e, i) in envVars" :key="i" class="envrow">
          <c-input-text v-model:value="e.k" placeholder="KEY" />
          <c-input-text v-model:value="e.v" placeholder="value" />
          <c-button size="small" variant="text" @click="removeEnv(i)">
            ✕
          </c-button>
        </div>
        <c-button size="small" mt-2 @click="addEnv">
          + Add variable
        </c-button>
      </div>
    </c-card>

    <c-card mt-3 title="Install">
      <c-input-text v-model:value="wantedBy" label="WantedBy" placeholder="multi-user.target" />
    </c-card>

    <c-card mt-4 title=".service preview">
      <pre class="out">{{ output }}</pre>
      <div class="actions">
        <c-button size="small" @click="copy(output, { notificationMessage: 'Unit file copied' })">
          Copy
        </c-button>
        <c-button size="small" @click="download">
          Download .service
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.presets { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.presets .lbl, .env .lbl { color: #6f9f9b; font-size: 13px; }
.env { margin-top: 14px; }
.envrow { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; margin-top: 8px; align-items: center; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
</style>
