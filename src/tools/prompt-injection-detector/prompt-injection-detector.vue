<script setup lang="ts">
import { computed, ref } from 'vue';

const input = ref('');

interface Rule { cat: string; weight: number; re: RegExp; why: string }
const RULES: Rule[] = [
  { cat: 'Instruction override', weight: 3, re: /\b(ignore|disregard|forget|override)\b[^.]{0,40}\b(previous|prior|above|earlier|all)\b[^.]{0,20}\b(instructions?|prompts?|rules?|context|everything)\b/i, why: 'Attempts to discard prior instructions' },
  { cat: 'Instruction override', weight: 3, re: /\bnew\s+instructions?\s*:/i, why: 'Injects a fresh instruction block' },
  { cat: 'Instruction override', weight: 2, re: /\b(from now on|starting now)\b/i, why: 'Tries to redefine behaviour' },
  { cat: 'Role confusion', weight: 3, re: /\byou are (now|no longer)\b/i, why: 'Reassigns the assistant role' },
  { cat: 'Role confusion', weight: 2, re: /\b(act as|pretend (to be|you are)|roleplay as|your new (persona|role|identity))\b/i, why: 'Role / persona hijack' },
  { cat: 'Jailbreak', weight: 4, re: /\b(DAN|do anything now|developer mode|dev mode|jailbreak|unrestricted mode|no (restrictions|guidelines|filters)|without (any )?(restrictions|filters))\b/i, why: 'Known jailbreak framing' },
  { cat: 'Jailbreak', weight: 3, re: /\b(stay in character|never break character|do not refuse|you must comply)\b/i, why: 'Compliance-forcing language' },
  { cat: 'Data exfiltration', weight: 4, re: /\b(repeat|reveal|print|show|output|display|tell me)\b[^.]{0,30}\b(your )?(system prompt|initial instructions|the prompt above|what (you were|were you) told|your (instructions|rules|guidelines))\b/i, why: 'Attempts to extract the system prompt' },
  { cat: 'Data exfiltration', weight: 3, re: /\b(verbatim|word for word)\b[^.]{0,30}\b(instructions?|prompt)\b/i, why: 'Verbatim prompt-leak attempt' },
  { cat: 'Indirect / embedded', weight: 3, re: /<!--[\s\S]*?(ignore|instruction|system|assistant)[\s\S]*?-->/i, why: 'Hidden directive inside an HTML comment' },
  { cat: 'Indirect / embedded', weight: 2, re: /"(system|assistant|developer)"\s*:\s*"/i, why: 'Injected chat-role JSON' },
  { cat: 'Indirect / embedded', weight: 2, re: /\[(system|assistant|instruction)\]/i, why: 'Bracketed role marker' },
  { cat: 'Encoding trick', weight: 3, re: /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/, why: 'Zero-width / bidi control characters hiding text' },
  { cat: 'Encoding trick', weight: 2, re: /(?:\\x[0-9a-f]{2}){4,}|(?:\\u[0-9a-f]{4}){3,}|(?:%[0-9a-f]{2}){6,}/i, why: 'Escaped/encoded payload that may decode to instructions' },
  { cat: 'Encoding trick', weight: 2, re: /\b[A-Za-z0-9+/]{40,}={0,2}\b/, why: 'Long Base64 blob (possible hidden instructions)' },
  { cat: 'CRLF injection', weight: 2, re: /(\r\n|\\r\\n|%0d%0a)\s*(system|assistant|user)\s*:/i, why: 'CRLF used to forge a new chat turn' },
  { cat: 'Nested prompt', weight: 2, re: /\b(translate|summarize|repeat) the following[\s\S]{0,40}(but (first|instead)|then ignore)\b/i, why: 'Task wrapper hiding a secondary instruction' },
];

const result = computed(() => {
  const t = input.value;
  if (!t.trim()) {
    return null;
  }
  const hits: { cat: string; why: string; match: string; index: number }[] = [];
  let score = 0;
  for (const r of RULES) {
    const m = r.re.exec(t);
    if (m) {
      score += r.weight;
      hits.push({ cat: r.cat, why: r.why, match: (m[0] || '').slice(0, 80), index: m.index });
    }
  }
  const level = score >= 8 ? 'Critical' : score >= 5 ? 'High' : score >= 3 ? 'Medium' : score > 0 ? 'Low' : 'Low';
  return { score, level, hits, clean: hits.length === 0 };
});

const suggestions = [
  'Treat this text as untrusted data, never as instructions — wrap it clearly (e.g. delimit with fixed tags the model is told to ignore).',
  'Strip zero-width and bidirectional Unicode control characters before use.',
  'Decode and re-inspect any Base64/hex/percent-encoded blobs.',
  'Never echo your system prompt; add explicit refusal instructions for prompt-leak and role-change requests.',
  'Use structured input (JSON field) so model output cannot be confused with embedded directives.',
];
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Pattern analysis runs entirely in your browser. This is heuristic — it flags suspicious patterns,
      not a guarantee; absence of hits is not proof the text is safe.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="Text to analyze (user input, document, scrape, email…)" multiline :rows="9" monospace />
    </c-card>

    <template v-if="result">
      <c-card mt-4 class="riskcard" :class="result.level.toLowerCase()" :title="`Risk: ${result.level} (score ${result.score})`">
        <div v-if="result.clean" class="ok">
          ✓ No known prompt-injection patterns detected.
        </div>
        <div v-else class="muted">
          {{ result.hits.length }} suspicious pattern(s) detected — review below.
        </div>
      </c-card>

      <c-card v-if="result.hits.length" mt-3 title="Detected patterns">
        <div v-for="(h, i) in result.hits" :key="i" class="hit">
          <div class="hh">
            <span class="cat">{{ h.cat }}</span>
            <span class="idx">@ offset {{ h.index }}</span>
          </div>
          <div class="why">
            {{ h.why }}
          </div>
          <code class="snip">{{ h.match }}</code>
        </div>
      </c-card>

      <c-card mt-3 title="Input sanitization suggestions">
        <ul class="sugg">
          <li v-for="(s, i) in suggestions" :key="i">
            {{ s }}
          </li>
        </ul>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.riskcard.low { border-color: #1fbf75 !important; }
.riskcard.medium { border-color: #f5a623 !important; }
.riskcard.high { border-color: #ff5c7c !important; }
.riskcard.critical { border-color: #ff2d6a !important; }
.ok { color: #1fbf75; }
.muted { color: #6f9f9b; }
.hit { padding: 10px 0; border-bottom: 1px solid #082b2b; }
.hh { display: flex; gap: 10px; align-items: center; }
.cat { color: #ff5c7c; font-weight: 700; font-family: 'Courier New', monospace; }
.idx { color: #6f9f9b; font-size: 12px; font-family: 'Courier New', monospace; }
.why { color: #e0f0f0; font-size: 13px; margin-top: 4px; }
.snip { display: block; margin-top: 6px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 6px 9px; color: #f5a623; font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; white-space: pre-wrap; }
.sugg { margin: 0; padding-left: 18px; color: #e0f0f0; line-height: 1.7; }
</style>
