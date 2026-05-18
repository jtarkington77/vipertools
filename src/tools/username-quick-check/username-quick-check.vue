<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const username = ref('');
const checking = ref(false);

const PLATFORMS: { name: string; url: (u: string) => string }[] = [
  { name: 'GitHub', url: u => `https://github.com/${u}` },
  { name: 'GitLab', url: u => `https://gitlab.com/${u}` },
  { name: 'Twitter / X', url: u => `https://x.com/${u}` },
  { name: 'Instagram', url: u => `https://instagram.com/${u}` },
  { name: 'TikTok', url: u => `https://www.tiktok.com/@${u}` },
  { name: 'YouTube', url: u => `https://www.youtube.com/@${u}` },
  { name: 'Reddit', url: u => `https://www.reddit.com/user/${u}` },
  { name: 'LinkedIn', url: u => `https://www.linkedin.com/in/${u}` },
  { name: 'Pinterest', url: u => `https://www.pinterest.com/${u}` },
  { name: 'Twitch', url: u => `https://www.twitch.tv/${u}` },
  { name: 'Steam', url: u => `https://steamcommunity.com/id/${u}` },
  { name: 'Mastodon.social', url: u => `https://mastodon.social/@${u}` },
  { name: 'Hacker News', url: u => `https://news.ycombinator.com/user?id=${u}` },
  { name: 'Dev.to', url: u => `https://dev.to/${u}` },
  { name: 'Medium', url: u => `https://medium.com/@${u}` },
  { name: 'Keybase', url: u => `https://keybase.io/${u}` },
];

const results = ref<Record<string, 'unknown' | 'checking' | 'reachable' | 'cors'>>({});

const rows = computed(() => {
  const u = username.value.trim();
  return PLATFORMS.map(p => ({ name: p.name, url: u ? p.url(u) : '', state: results.value[p.name] ?? 'unknown' }));
});

async function checkAll() {
  const u = username.value.trim();
  if (!u) {
    return;
  }
  checking.value = true;
  results.value = {};
  await Promise.all(PLATFORMS.map(async (p) => {
    results.value[p.name] = 'checking';
    try {
      // Browsers block cross-origin reads of social sites. A no-cors HEAD
      // always yields an opaque response, so it can NOT confirm existence —
      // we only mark that a manual check is required (never a false positive).
      await fetch(p.url(u), { method: 'HEAD', mode: 'no-cors' });
      results.value[p.name] = 'cors';
    }
    catch {
      results.value[p.name] = 'cors';
    }
  }));
  checking.value = false;
}

function copyAll() {
  const u = username.value.trim();
  if (!u) {
    return;
  }
  copy(PLATFORMS.map(p => `${p.name}: ${p.url(u)}`).join('\n'), { notificationMessage: 'All profile URLs copied' });
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Link generator + manual helper (not a definitive checker)" mb-3>
      Browser CORS prevents reliably reading social profiles, so this tool never reports a false "found/not found".
      It builds the exact profile URLs and you confirm by clicking. Use ViperShadow / ViperGlass for deep OSINT.
    </c-alert>

    <c-card>
      <div class="row">
        <c-input-text v-model:value="username" label="Username" placeholder="johndoe" class="grow" @keyup.enter="checkAll" />
        <c-button :disabled="checking || !username.trim()" @click="checkAll">
          {{ checking ? 'Probing…' : 'Probe (best-effort)' }}
        </c-button>
        <c-button :disabled="!username.trim()" @click="copyAll">
          Copy all URLs
        </c-button>
      </div>
    </c-card>

    <c-card v-if="username.trim()" mt-4 title="Profiles">
      <div v-for="r in rows" :key="r.name" class="prow">
        <span class="pname">{{ r.name }}</span>
        <a class="purl" :href="r.url" target="_blank" rel="noopener noreferrer">{{ r.url }}</a>
        <span class="pstate" :class="r.state">
          {{ r.state === 'checking' ? 'probing…' : r.state === 'cors' ? 'check manually ↗' : 'open to check ↗' }}
        </span>
        <c-button size="small" variant="text" circle title="Copy URL" @click="copy(r.url, { notificationMessage: 'URL copied' })">
          <icon-mdi-content-copy />
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 820px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.grow { flex: 1 1 220px; }
.prow { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #082b2b; }
.pname { width: 130px; flex: none; color: #00d4c8; font-family: 'Courier New', monospace; }
.purl { flex: 1; color: #e0f0f0; font-family: 'Courier New', monospace; font-size: 13px; word-break: break-all; text-decoration: none; }
.purl:hover { color: #00d4c8; text-decoration: underline; }
.pstate { font-size: 12px; font-family: 'Courier New', monospace; flex: none; }
.pstate.cors { color: #f5a623; }
.pstate.checking { color: #6f9f9b; }
.pstate.unknown { color: #6f9f9b; }
</style>
