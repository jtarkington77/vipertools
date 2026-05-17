<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const kind = ref<'http' | 'tcp' | 'command' | 'database'>('http');
const kindOpts = [
  { label: 'HTTP', value: 'http' },
  { label: 'TCP', value: 'tcp' },
  { label: 'Command', value: 'command' },
  { label: 'Database', value: 'database' },
];

const interval = ref('30s');
const timeout = ref('5s');
const retries = ref('3');
const startPeriod = ref('10s');

const httpUrl = ref('http://localhost:8080/health');
const httpStatus = ref('200');
const httpHeader = ref('');

const tcpHost = ref('localhost');
const tcpPort = ref('5432');

const cmd = ref('pg_isready -U postgres');

const dbType = ref<'postgres' | 'mysql' | 'redis' | 'mongo'>('postgres');
const dbOpts = ['postgres', 'mysql', 'redis', 'mongo'].map(v => ({ label: v, value: v }));

const test = computed(() => {
  switch (kind.value) {
    case 'http': {
      const hdr = httpHeader.value.trim() ? ` -H "${httpHeader.value.trim()}"` : '';
      return `curl -fsS${hdr} -o /dev/null -w "%{http_code}" ${httpUrl.value} | grep -q ${httpStatus.value}`;
    }
    case 'tcp':
      return `nc -z ${tcpHost.value} ${tcpPort.value}`;
    case 'command':
      return cmd.value;
    case 'database':
      return {
        postgres: 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
        mysql: 'mysqladmin ping -h localhost --silent',
        redis: 'redis-cli ping | grep -q PONG',
        mongo: 'mongosh --eval "db.adminCommand(\'ping\')" --quiet',
      }[dbType.value];
  }
  return '';
});

const dockerfile = computed(() =>
  `HEALTHCHECK --interval=${interval.value} --timeout=${timeout.value} --start-period=${startPeriod.value} --retries=${retries.value} \\\n  CMD ${test.value} || exit 1\n`);

const compose = computed(() =>
  `    healthcheck:\n      test: ["CMD-SHELL", "${test.value.replace(/"/g, '\\"')}"]\n      interval: ${interval.value}\n      timeout: ${timeout.value}\n      retries: ${retries.value}\n      start_period: ${startPeriod.value}\n`);
</script>

<template>
  <div class="tool">
    <c-card>
      <c-buttons-select v-model:value="kind" :options="kindOpts" label="Service type" mb-3 />
      <div class="grid">
        <template v-if="kind === 'http'">
          <c-input-text v-model:value="httpUrl" label="URL" />
          <c-input-text v-model:value="httpStatus" label="Expected status" />
          <c-input-text v-model:value="httpHeader" label="Header (optional)" placeholder="Authorization: Bearer x" />
        </template>
        <template v-else-if="kind === 'tcp'">
          <c-input-text v-model:value="tcpHost" label="Host" />
          <c-input-text v-model:value="tcpPort" label="Port" />
        </template>
        <template v-else-if="kind === 'command'">
          <c-input-text v-model:value="cmd" label="Test command" />
        </template>
        <template v-else>
          <c-select v-model:value="dbType" :options="dbOpts" label="Database" />
        </template>
      </div>
    </c-card>

    <c-card mt-3 title="Timing">
      <div class="grid">
        <c-input-text v-model:value="interval" label="interval" />
        <c-input-text v-model:value="timeout" label="timeout" />
        <c-input-text v-model:value="retries" label="retries" />
        <c-input-text v-model:value="startPeriod" label="start-period" />
      </div>
    </c-card>

    <c-card mt-4 title="Dockerfile HEALTHCHECK">
      <pre class="out">{{ dockerfile }}</pre>
      <c-button size="small" mt-2 @click="copy(dockerfile, { notificationMessage: 'Dockerfile snippet copied' })">
        Copy
      </c-button>
    </c-card>

    <c-card mt-4 title="docker-compose healthcheck">
      <pre class="out">{{ compose }}</pre>
      <c-button size="small" mt-2 @click="copy(compose, { notificationMessage: 'Compose snippet copied' })">
        Copy
      </c-button>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
</style>
