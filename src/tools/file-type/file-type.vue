<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { FileTypeResult } from 'file-type';
import { fileTypeFromBuffer } from 'file-type';
import { matchSignatures, parseHexInput } from './file-type.signatures';
import InputCopyable from '../../components/InputCopyable.vue';
import { useCopy } from '@/composable/copy';

const { t } = useI18n();
const { copy } = useCopy();

const status = ref<'idle' | 'done' | 'error' | 'processing'>('idle');
const file = ref<File | null>(null);
const type = ref<FileTypeResult | undefined>(undefined);
const bytes = ref<Uint8Array | null>(null);
const sourceName = ref('');
const hexInput = ref('');
const hexError = ref('');

async function analyse(buf: Uint8Array, name: string) {
  bytes.value = buf;
  sourceName.value = name;
  status.value = 'processing';
  try {
    type.value = await fileTypeFromBuffer(buf.slice(0, 4100));
    status.value = 'done';
  }
  catch {
    type.value = undefined;
    status.value = 'done'; // signature DB can still match
  }
}

async function onFileUploaded(uploadedFile: File) {
  file.value = uploadedFile;
  const ab = await uploadedFile.arrayBuffer();
  await analyse(new Uint8Array(ab), uploadedFile.name);
}

function onHex() {
  hexError.value = '';
  try {
    const b = parseHexInput(hexInput.value);
    file.value = null;
    analyse(b, '(pasted hex)');
  }
  catch (e: any) {
    hexError.value = e?.message ?? String(e);
  }
}

const sigMatches = computed(() => (bytes.value ? matchSignatures(bytes.value) : []));

// Detected extensions = from file-type pkg + signature DB.
const detectedExts = computed(() => {
  const set = new Set<string>();
  if (type.value?.ext) {
    set.add(type.value.ext.toLowerCase());
  }
  for (const m of sigMatches.value) {
    for (const e of m.sig.exts) {
      if (e) {
        set.add(e.toLowerCase());
      }
    }
  }
  return [...set];
});

const claimedExt = computed(() => {
  const n = file.value?.name ?? '';
  const i = n.lastIndexOf('.');
  return i > 0 ? n.slice(i + 1).toLowerCase() : '';
});

const extensionVerdict = computed(() => {
  if (!file.value || !claimedExt.value || !detectedExts.value.length) {
    return null;
  }
  const ok = detectedExts.value.includes(claimedExt.value)
    || (claimedExt.value === 'jpeg' && detectedExts.value.includes('jpg'))
    || (['docx', 'xlsx', 'pptx', 'jar', 'apk'].includes(claimedExt.value) && detectedExts.value.includes('zip'));
  return { ok, claimed: claimedExt.value };
});

const firstBytesHex = computed(() => {
  if (!bytes.value) {
    return '';
  }
  return Array.from(bytes.value.slice(0, 16), b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
});
</script>

<template>
  <div>
    <div style="flex: 0 0 100%" mb-3>
      <div mx-auto max-w-600px>
        <c-file-upload
          :title="t('tools.file-type.texts.title-drag-and-drop-a-file-here-or-click-to-select-a-file')"
          @file-upload="onFileUploaded"
        />
        <div class="orsep">
          — or paste raw hex bytes —
        </div>
        <c-input-text v-model:value="hexInput" multiline :rows="3" monospace placeholder="25 50 44 46 2D … (file header bytes)" mb-2 />
        <c-button @click="onHex">
          Identify from hex
        </c-button>
        <c-alert v-if="hexError" type="error" mt-2>
          {{ hexError }}
        </c-alert>
      </div>
    </div>

    <div mt-3 flex justify-center>
      <n-spin v-if="status === 'processing'" size="small" />
      <c-alert v-else-if="status === 'error'" type="error">
        {{ $t('tools.file-type.texts.an-error-occured-processing') }} <span>{{ file?.name }}</span>
      </c-alert>

      <div v-else-if="status === 'done'" class="resultwrap">
        <c-card :title="t('tools.file-type.texts.title-information')">
          <InputCopyable
            :value="sourceName"
            :label="t('tools.file-type.texts.label-file-name')"
            label-position="left" label-width="130px" label-align="right" readonly mt-2
          />
          <InputCopyable
            :value="type?.ext || (detectedExts[0] ?? '<unknown>')"
            :label="t('tools.file-type.texts.label-extension')"
            label-position="left" label-width="130px" label-align="right" readonly mt-2
          />
          <InputCopyable
            :value="type?.mime || (sigMatches[0]?.sig.mime ?? '<unknown>')"
            :label="t('tools.file-type.texts.label-mime-type')"
            label-position="left" label-width="130px" label-align="right" readonly mt-2
          />
          <InputCopyable
            :value="firstBytesHex"
            label="First 16 bytes" label-position="left" label-width="130px" label-align="right" readonly mt-2
          />
        </c-card>

        <c-card mt-3 title="Magic-byte signature matches">
          <div v-if="!sigMatches.length" class="muted">
            No signature in the local database (50+) matched. The `file-type` library result above (if any) still applies.
          </div>
          <div v-for="(m, i) in sigMatches" :key="i" class="sig">
            <div class="signame">
              {{ m.sig.name }}
            </div>
            <table class="kv">
              <tbody>
                <tr><td>MIME</td><td class="mono">{{ m.sig.mime }}</td></tr>
                <tr><td>Magic bytes</td><td class="mono">{{ m.magicHex }} <span class="muted">@ offset {{ m.sig.offset }}</span></td></tr>
                <tr><td>Common ext.</td><td class="mono">{{ m.sig.exts.filter(Boolean).join(', ') }}</td></tr>
              </tbody>
            </table>
            <c-button size="small" variant="text" @click="copy(m.sig.mime, { notificationMessage: 'MIME copied' })">
              Copy MIME
            </c-button>
          </div>
        </c-card>

        <c-alert
          v-if="extensionVerdict"
          :type="extensionVerdict.ok ? 'success' : 'error'"
          :title="extensionVerdict.ok ? 'Extension matches detected type' : '⚠ Extension MISMATCH — possible masquerading'"
          mt-3
        >
          File is named <code>.{{ extensionVerdict.claimed }}</code> but the content signature indicates
          <code>{{ detectedExts.join(', ') || 'unknown' }}</code>.
          <template v-if="!extensionVerdict.ok">
            A mismatched extension can indicate a deliberately disguised file.
          </template>
        </c-alert>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.orsep { text-align: center; color: #6f9f9b; font-size: 12px; margin: 14px 0 10px; }
.resultwrap { width: 100%; max-width: 640px; }
.muted { color: #6f9f9b; }
.sig { padding: 10px 0; border-bottom: 1px solid #082b2b; }
.signame { color: #00d4c8; font-family: 'Courier New', monospace; font-weight: 700; margin-bottom: 4px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 5px 6px; border-bottom: 1px solid #082b2b; }
.kv td:first-child { color: #6f9f9b; width: 110px; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
code { background: #020d0d; padding: 1px 6px; border-radius: 3px; color: #00d4c8; font-family: 'Courier New', monospace; }
</style>
