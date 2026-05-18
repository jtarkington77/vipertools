<script setup lang="ts">
import { computed, ref } from 'vue';

const text = ref('');

const NAMED: Record<number, string> = {
  0x200B: 'ZERO WIDTH SPACE',
  0x200C: 'ZERO WIDTH NON-JOINER',
  0x200D: 'ZERO WIDTH JOINER',
  0x200E: 'LEFT-TO-RIGHT MARK',
  0x200F: 'RIGHT-TO-LEFT MARK',
  0x202A: 'LEFT-TO-RIGHT EMBEDDING',
  0x202B: 'RIGHT-TO-LEFT EMBEDDING',
  0x202C: 'POP DIRECTIONAL FORMATTING',
  0x202D: 'LEFT-TO-RIGHT OVERRIDE',
  0x202E: 'RIGHT-TO-LEFT OVERRIDE',
  0x2060: 'WORD JOINER',
  0xFEFF: 'ZERO WIDTH NO-BREAK SPACE / BOM',
  0x00AD: 'SOFT HYPHEN',
  0x00A0: 'NO-BREAK SPACE',
  0x2007: 'FIGURE SPACE',
  0x202F: 'NARROW NO-BREAK SPACE',
  0x2061: 'FUNCTION APPLICATION',
  0x2062: 'INVISIBLE TIMES',
  0x2063: 'INVISIBLE SEPARATOR',
  0x2064: 'INVISIBLE PLUS',
  0x180E: 'MONGOLIAN VOWEL SEPARATOR',
  0x115F: 'HANGUL CHOSEONG FILLER',
};
// A few common homograph (confusable) characters → ASCII look-alike.
const HOMOGRAPH: Record<number, string> = {
  0x0430: 'Cyrillic а (looks like a)',
  0x0435: 'Cyrillic е (looks like e)',
  0x043E: 'Cyrillic о (looks like o)',
  0x0440: 'Cyrillic р (looks like p)',
  0x0441: 'Cyrillic с (looks like c)',
  0x0445: 'Cyrillic х (looks like x)',
  0x0455: 'Cyrillic ѕ (looks like s)',
  0x0501: 'Cyrillic ԁ (looks like d)',
  0x0391: 'Greek Α (looks like A)',
  0x039F: 'Greek Ο (looks like O)',
  0x0392: 'Greek Β (looks like B)',
  0x2024: 'ONE DOT LEADER (looks like .)',
  0x2044: 'FRACTION SLASH (looks like /)',
  0xFF0E: 'FULLWIDTH FULL STOP (looks like .)',
};

async function onFile(file: File) {
  text.value = await file.text();
}

const findings = computed(() => {
  const s = text.value;
  if (!s) {
    return null;
  }
  const hidden: { idx: number; cp: number; name: string; kind: string }[] = [];
  for (let i = 0; i < s.length; i++) {
    const cp = s.codePointAt(i)!;
    if (NAMED[cp]) {
      const rtl = cp === 0x202E || cp === 0x202B || cp === 0x202D;
      hidden.push({ idx: i, cp, name: NAMED[cp], kind: rtl ? 'bidi-override' : 'invisible' });
    }
    else if (HOMOGRAPH[cp]) {
      hidden.push({ idx: i, cp, name: HOMOGRAPH[cp], kind: 'homograph' });
    }
    else if ((cp >= 0xE0000 && cp <= 0xE007F)) {
      hidden.push({ idx: i, cp, name: 'TAG character (invisible)', kind: 'invisible' });
      i++;
    }
  }

  // HTML hidden patterns
  const htmlHidden: string[] = [];
  const rules = [
    { re: /style\s*=\s*["'][^"']*display\s*:\s*none/gi, msg: 'display:none element' },
    { re: /style\s*=\s*["'][^"']*visibility\s*:\s*hidden/gi, msg: 'visibility:hidden element' },
    { re: /style\s*=\s*["'][^"']*opacity\s*:\s*0(?!\.)/gi, msg: 'opacity:0 element' },
    { re: /style\s*=\s*["'][^"']*font-size\s*:\s*0/gi, msg: 'font-size:0 element' },
    { re: /color\s*:\s*#?(?:fff(?:fff)?|white)\b/gi, msg: 'white-colored text (check background)' },
    { re: /<[^>]+hidden(?:\s|>|=)/gi, msg: 'hidden HTML attribute' },
  ];
  for (const r of rules) {
    const m = s.match(r.re);
    if (m) {
      htmlHidden.push(`${r.msg} ×${m.length}`);
    }
  }

  return { hidden, htmlHidden, total: hidden.length };
});

const marked = computed(() => {
  const s = text.value;
  if (!s || !findings.value) {
    return '';
  }
  const set = new Set(findings.value.hidden.map(h => h.idx));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    out += set.has(i) ? `⟦U+${s.codePointAt(i)!.toString(16).toUpperCase().padStart(4, '0')}⟧` : s[i];
  }
  return out;
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Text and files are inspected in your browser only.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="text" label="Text or HTML" multiline :rows="7" monospace placeholder="Paste text/HTML, or upload a file below…" />
      <div mt-2>
        <c-file-upload title="…or drop a .txt / .html / .docx-extracted text file" @file-upload="onFile" />
      </div>
    </c-card>

    <template v-if="findings">
      <c-card mt-4 :class="findings.total || findings.htmlHidden.length ? 'badcard' : 'okcard'" :title="`${findings.total} hidden character(s) found`">
        <div v-if="!findings.total && !findings.htmlHidden.length" class="muted">
          No hidden / invisible / homograph characters or hidden HTML patterns detected.
        </div>
        <ul v-if="findings.htmlHidden.length" class="htmlh">
          <li v-for="(h, i) in findings.htmlHidden" :key="i">
            HTML: {{ h }}
          </li>
        </ul>
      </c-card>

      <c-card v-if="findings.hidden.length" mt-3 title="Character breakdown">
        <table class="kv">
          <thead><tr><th>#</th><th>Index</th><th>Code point</th><th>Name</th><th>Kind</th></tr></thead>
          <tbody>
            <tr v-for="(h, i) in findings.hidden" :key="i">
              <td>{{ i + 1 }}</td>
              <td class="mono">{{ h.idx }}</td>
              <td class="mono">U+{{ h.cp.toString(16).toUpperCase().padStart(4, '0') }}</td>
              <td>{{ h.name }}</td>
              <td><span class="kind" :class="h.kind">{{ h.kind }}</span></td>
            </tr>
          </tbody>
        </table>
      </c-card>

      <c-card v-if="findings.hidden.length" mt-3 title="Highlighted text (hidden chars marked)">
        <pre class="out">{{ marked }}</pre>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.okcard { border-color: #1fbf75 !important; }
.badcard { border-color: #ff5c7c !important; }
.muted { color: #6f9f9b; }
.htmlh { margin: 0; padding-left: 18px; color: #f5a623; line-height: 1.6; }
.kv { width: 100%; border-collapse: collapse; font-size: 13px; }
.kv th { text-align: left; color: #6f9f9b; padding: 6px; border-bottom: 1px solid #0a3a3a; font-weight: 600; }
.kv td { padding: 6px; border-bottom: 1px solid #082b2b; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.kind { font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid; }
.kind.invisible { color: #f5a623; border-color: #f5a623; }
.kind.bidi-override { color: #ff5c7c; border-color: #ff5c7c; }
.kind.homograph { color: #9b8cff; border-color: #9b8cff; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #e0f0f0; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
</style>
