<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useCopy } from '@/composable/copy';

interface Entry {
  command: string
  description: string
  example?: string
}
interface Section {
  id: string
  title: string
  entries: Entry[]
}

const { copy } = useCopy();

const sections: Section[] = [
  {
    id: 'install',
    title: 'Installation & Setup',
    entries: [
      { command: 'npm install -g @anthropic-ai/claude-code', description: 'Install the Claude Code CLI globally via npm.' },
      { command: 'curl -fsSL https://claude.ai/install.sh | bash', description: 'Install via the native installer script (macOS / Linux / WSL).' },
      { command: 'irm https://claude.ai/install.ps1 | iex', description: 'Install on Windows via PowerShell.' },
      { command: 'claude', description: 'Start an interactive Claude Code session in the current directory.' },
      { command: 'claude update', description: 'Update Claude Code to the latest version.' },
      { command: 'claude install', description: 'Install/repair the native build of Claude Code.' },
      { command: 'claude migrate-installer', description: 'Migrate from the npm install to the native installer.' },
      { command: 'claude doctor', description: 'Diagnose installation, auto-updater and environment health.' },
      { command: '/login', description: 'Authenticate with your Anthropic / Claude account from inside a session.' },
      { command: '/terminal-setup', description: 'Install Shift+Enter key binding for newlines (iTerm2 / VS Code).' },
      { command: 'claude config set -g theme dark', description: 'Set a global configuration value (here: the UI theme).' },
    ],
  },
  {
    id: 'basic',
    title: 'Basic Commands',
    entries: [
      { command: 'claude', description: 'Launch the interactive REPL in the current project.' },
      { command: 'claude "fix the failing build"', description: 'Start a session with an initial prompt.' },
      { command: 'claude -p "summarize this repository"', description: 'Print mode: run once, print the result, and exit (non-interactive).' },
      { command: 'cat logs.txt | claude -p "explain these errors"', description: 'Pipe stdin into Claude in print mode.' },
      { command: 'claude -c', description: 'Continue the most recent conversation in this directory.' },
      { command: 'claude -c -p "is the build green now?"', description: 'Continue the latest conversation non-interactively.' },
      { command: 'claude -r "<session-id>" "finish the refactor"', description: 'Resume a specific session by id with a new prompt.' },
      { command: 'claude --help', description: 'Show the full list of CLI commands and flags.' },
      { command: 'claude --version', description: 'Print the installed Claude Code version.' },
      { command: 'claude config', description: 'View or edit configuration values.', example: 'claude config list' },
    ],
  },
  {
    id: 'files',
    title: 'File Operations',
    entries: [
      { command: '@path/to/file', description: 'Reference a file (or @dir/) in your prompt so Claude reads it first.', example: 'Explain what @src/index.ts does and refactor it' },
      { command: '/init', description: 'Generate a CLAUDE.md describing the codebase so Claude has project context.' },
      { command: '/memory', description: 'Open the CLAUDE.md memory files in your editor.' },
      { command: '# <note>', description: 'Start a line with # to quickly save a memory/convention to CLAUDE.md.', example: '# always use pnpm, never npm' },
      { command: 'claude -p "..." --output-format json', description: 'Run a file-changing task non-interactively and capture structured JSON.' },
      { command: 'claude --add-dir ../shared ../libs', description: 'Give Claude access to additional working directories beyond the cwd.' },
      { command: 'claude --permission-mode plan', description: 'Start in plan mode so Claude proposes file changes before applying them.' },
    ],
  },
  {
    id: 'git',
    title: 'Git Integration',
    entries: [
      { command: 'commit my changes', description: 'Ask Claude (in-session) to stage and commit with a generated message.' },
      { command: 'claude -p "create a pull request for this branch"', description: 'Claude uses the gh CLI to push and open a PR.' },
      { command: '/review', description: 'Review the pending changes or a pull request.' },
      { command: '/pr-comments', description: 'Fetch and display review comments from a GitHub pull request.' },
      { command: '/install-github-app', description: 'Set up the Claude GitHub Action for @claude PR / issue automation.' },
      { command: 'claude -p "what changed in the last 5 commits?"', description: 'Have Claude inspect git history and summarize it.' },
      { command: '!git status', description: 'Run a git command inline without leaving the prompt (! prefix).', example: '!git diff --stat' },
    ],
  },
  {
    id: 'mcp',
    title: 'MCP (Model Context Protocol)',
    entries: [
      { command: 'claude mcp', description: 'Manage Model Context Protocol servers.' },
      { command: 'claude mcp add <name> <command> [args...]', description: 'Add a local (stdio) MCP server.', example: 'claude mcp add github npx -y @modelcontextprotocol/server-github' },
      { command: 'claude mcp add --transport sse <name> <url>', description: 'Add a remote MCP server over SSE.' },
      { command: 'claude mcp add --transport http <name> <url>', description: 'Add a remote MCP server over streamable HTTP.' },
      { command: 'claude mcp add --scope project <name> ...', description: 'Scope a server to the project (.mcp.json); also -s user / local.' },
      { command: 'claude mcp add-json <name> \'{...}\'', description: 'Add an MCP server from a raw JSON config string.' },
      { command: 'claude mcp add-from-claude-desktop', description: 'Import MCP servers configured in Claude Desktop.' },
      { command: 'claude mcp list', description: 'List all configured MCP servers.' },
      { command: 'claude mcp get <name>', description: 'Show configuration details for one MCP server.' },
      { command: 'claude mcp remove <name>', description: 'Remove a configured MCP server.' },
      { command: 'claude mcp reset-project-choices', description: 'Reset approved/rejected project MCP server choices.' },
      { command: 'claude mcp serve', description: 'Run Claude Code itself as an MCP server for other clients.' },
      { command: 'claude --mcp-config <file>', description: 'Load MCP server definitions from a specific JSON file.' },
      { command: '.mcp.json', description: 'Project-scoped MCP config committed to the repo and shared with the team.' },
      { command: '/mcp', description: 'View status and authenticate (OAuth) MCP servers from inside a session.' },
    ],
  },
  {
    id: 'slash',
    title: 'Slash Commands',
    entries: [
      { command: '/bug', description: 'Report a bug — sends the conversation to Anthropic.' },
      { command: '/clear', description: 'Clear the conversation history and free the context window.' },
      { command: '/compact [instructions]', description: 'Summarize and compact the conversation, optionally with focus instructions.' },
      { command: '/config', description: 'Open the settings / configuration panel.' },
      { command: '/cost', description: 'Show token usage and the cost of the current session.' },
      { command: '/doctor', description: 'Check the health of your Claude Code installation.' },
      { command: '/help', description: 'List all available slash commands and usage.' },
      { command: '/init', description: 'Create a CLAUDE.md project guide.' },
      { command: '/install-github-app', description: 'Set up the GitHub app/action for repo automation.' },
      { command: '/login', description: 'Switch Anthropic accounts / authenticate.' },
      { command: '/logout', description: 'Sign out of your Anthropic account.' },
      { command: '/memory', description: 'Edit the CLAUDE.md memory files.' },
      { command: '/model', description: 'Switch the active model (e.g. Opus / Sonnet / Haiku).' },
      { command: '/permissions', description: 'View or update tool allow/deny permission rules.' },
      { command: '/pr-comments', description: 'Show comments from a GitHub pull request.' },
      { command: '/release-notes', description: 'Show the Claude Code release notes / changelog.' },
      { command: '/review', description: 'Request a code review of a PR or the current changes.' },
      { command: '/status', description: 'Show account, model, API connectivity and session status.' },
      { command: '/terminal-setup', description: 'Install Shift+Enter newline key binding for your terminal.' },
      { command: '/vim', description: 'Toggle vim-style editing mode in the prompt.' },
      { command: '/agents', description: 'Create and manage specialized subagents.' },
      { command: '/mcp', description: 'Manage and authenticate MCP servers in-session.' },
    ],
  },
  {
    id: 'flags',
    title: 'CLI Flags & Options',
    entries: [
      { command: '-p, --print', description: 'Non-interactive print mode: run once and exit.' },
      { command: '-c, --continue', description: 'Continue the most recent conversation.' },
      { command: '-r, --resume [sessionId]', description: 'Resume a previous session (list, or by id).' },
      { command: '--model <model>', description: 'Set the model used for the session.', example: 'claude --model claude-sonnet-4-5' },
      { command: '--fallback-model <model>', description: 'Model to fall back to if the primary is overloaded (with -p).' },
      { command: '--allowedTools "<tools>"', description: 'Pre-approve tools so Claude does not prompt for them.', example: 'claude --allowedTools "Bash(git:*)" "Edit"' },
      { command: '--disallowedTools "<tools>"', description: 'Explicitly deny tools for the session.', example: 'claude --disallowedTools "Bash(rm:*)"' },
      { command: '--permission-mode <mode>', description: 'default | plan | acceptEdits | bypassPermissions.' },
      { command: '--permission-prompt-tool <tool>', description: 'MCP tool used to handle permission prompts in print mode.' },
      { command: '--dangerously-skip-permissions', description: 'Skip ALL permission prompts. Only in trusted, sandboxed contexts.' },
      { command: '--output-format <fmt>', description: 'With -p: text | json | stream-json.' },
      { command: '--input-format <fmt>', description: 'With -p: text | stream-json (for streaming input).' },
      { command: '--include-partial-messages', description: 'Stream partial message chunks (with --output-format stream-json).' },
      { command: '--max-turns <n>', description: 'Limit the number of agentic turns in print mode.' },
      { command: '--verbose', description: 'Enable verbose / full turn-by-turn logging.' },
      { command: '--add-dir <path...>', description: 'Add extra working directories Claude may read/write.' },
      { command: '--model <m> --settings <file>', description: 'Load settings from a JSON file (or inline JSON string).' },
      { command: '--mcp-config <file|json>', description: 'Load MCP servers from a file or JSON string.' },
      { command: '--append-system-prompt "<text>"', description: 'Append text to the system prompt (print mode).' },
      { command: '--session-id <uuid>', description: 'Use a specific session id for the conversation.' },
      { command: '--ide', description: 'Auto-connect to an IDE on startup if exactly one is available.' },
    ],
  },
  {
    id: 'env',
    title: 'Environment Variables',
    entries: [
      { command: 'ANTHROPIC_API_KEY', description: 'API key used for authentication (non-interactive / scripting).' },
      { command: 'ANTHROPIC_AUTH_TOKEN', description: 'Custom Authorization Bearer token (sent as "Bearer <token>").' },
      { command: 'ANTHROPIC_BASE_URL', description: 'Override the Anthropic API base URL (proxies / gateways).' },
      { command: 'ANTHROPIC_MODEL', description: 'Default model name to use.', example: 'export ANTHROPIC_MODEL=claude-sonnet-4-5' },
      { command: 'ANTHROPIC_SMALL_FAST_MODEL', description: 'Model used for background/lightweight tasks.' },
      { command: 'CLAUDE_CODE_USE_BEDROCK', description: 'Set to 1 to route through Amazon Bedrock.' },
      { command: 'CLAUDE_CODE_USE_VERTEX', description: 'Set to 1 to route through Google Vertex AI.' },
      { command: 'CLAUDE_CODE_MAX_OUTPUT_TOKENS', description: 'Maximum output tokens per response.' },
      { command: 'MAX_THINKING_TOKENS', description: 'Force a thinking-token budget for extended reasoning.' },
      { command: 'BASH_DEFAULT_TIMEOUT_MS', description: 'Default timeout for Bash tool commands (ms).' },
      { command: 'BASH_MAX_OUTPUT_LENGTH', description: 'Max characters of Bash output before truncation.' },
      { command: 'MCP_TIMEOUT', description: 'Timeout (ms) for MCP server startup.' },
      { command: 'MCP_TOOL_TIMEOUT', description: 'Timeout (ms) for individual MCP tool calls.' },
      { command: 'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC', description: 'Set to 1 to disable telemetry, error reporting and auto-updates.' },
      { command: 'DISABLE_TELEMETRY', description: 'Set to 1 to opt out of Statsig telemetry.' },
      { command: 'DISABLE_AUTOUPDATER', description: 'Set to 1 to disable the automatic updater.' },
      { command: 'HTTP_PROXY / HTTPS_PROXY', description: 'Route Claude Code network traffic through a proxy.' },
      { command: 'CLAUDE_CODE_API_KEY_HELPER_TTL_MS', description: 'Refresh interval for the apiKeyHelper credential script.' },
    ],
  },
  {
    id: 'keys',
    title: 'Keyboard Shortcuts',
    entries: [
      { command: 'Esc', description: 'Interrupt Claude mid-response (stops the current action).' },
      { command: 'Esc Esc', description: 'Rewind: edit a previous message / jump back in the conversation.' },
      { command: 'Ctrl+C', description: 'Cancel current input or generation; press again to exit.' },
      { command: 'Ctrl+D', description: 'Exit the Claude Code session.' },
      { command: 'Ctrl+L', description: 'Clear the terminal screen (keeps conversation history).' },
      { command: 'Ctrl+R', description: 'Toggle verbose output / reverse-search history.' },
      { command: 'Up / Down', description: 'Navigate prompt history.' },
      { command: 'Tab', description: 'Toggle extended thinking / accept autocomplete.' },
      { command: 'Shift+Tab', description: 'Cycle permission modes: normal → auto-accept edits → plan mode.' },
      { command: '\\ + Enter', description: 'Insert a newline (multiline input); also Option/Alt+Enter.' },
      { command: 'Shift+Enter', description: 'Newline after running /terminal-setup.' },
      { command: '@', description: 'Trigger file/path autocomplete to reference files.' },
      { command: '/', description: 'Open the slash-command menu.' },
      { command: '#', description: 'Start a line with # to add a memory to CLAUDE.md.' },
      { command: '!', description: 'Prefix to run a bash command directly (bash mode).' },
    ],
  },
  {
    id: 'tips',
    title: 'Tips & Tricks',
    entries: [
      { command: '! <command>', description: 'Run a shell command directly from the prompt; output is added to context.', example: '!npm run test' },
      { command: '# <memory>', description: 'Save a project convention to CLAUDE.md instantly from the prompt.' },
      { command: '.claude/commands/*.md', description: 'Define custom reusable slash commands as Markdown files.' },
      { command: '~/.claude/CLAUDE.md', description: 'Global personal memory loaded into every project session.' },
      { command: 'CLAUDE.md', description: 'Project guide auto-loaded into context every session — put conventions here.' },
      { command: 'claude -p "$(cat error.log)"', description: 'Pipe data into Claude via print mode for quick analysis.' },
      { command: 'claude --output-format stream-json -p "..."', description: 'Stream structured events for scripting/automation pipelines.' },
      { command: 'claude config set -g autoUpdates false', description: 'Disable automatic updates via global config.' },
      { command: 'Drag & drop / paste image', description: 'Drop or paste an image into the terminal to give Claude visual context.' },
      { command: 'Ctrl+V (paste image)', description: 'Paste a screenshot from the clipboard directly into the prompt.' },
    ],
  },
];

const search = ref('');
const collapsed = reactive<Record<string, boolean>>(
  Object.fromEntries(sections.map(s => [s.id, false])),
);

const query = computed(() => search.value.trim().toLowerCase());

function matches(entry: Entry, sectionTitle: string) {
  const q = query.value;
  if (!q) {
    return true;
  }
  return (
    entry.command.toLowerCase().includes(q)
    || entry.description.toLowerCase().includes(q)
    || (entry.example?.toLowerCase().includes(q) ?? false)
    || sectionTitle.toLowerCase().includes(q)
  );
}

const filteredSections = computed(() =>
  sections
    .map(section => ({
      ...section,
      entries: section.entries.filter(e => matches(e, section.title)),
    }))
    .filter(section => section.entries.length > 0),
);

const totalMatches = computed(() =>
  filteredSections.value.reduce((n, s) => n + s.entries.length, 0),
);

// When searching, every matching section is force-expanded.
function isOpen(sectionId: string) {
  if (query.value) {
    return true;
  }
  return !collapsed[sectionId];
}

function toggle(sectionId: string) {
  if (query.value) {
    return;
  }
  collapsed[sectionId] = !collapsed[sectionId];
}

function copyCommand(command: string) {
  copy(command, { notificationMessage: 'Copied to clipboard' });
}
</script>

<template>
  <div class="cc-memo">
    <div class="search-bar">
      <icon-mdi-magnify class="search-icon" />
      <input
        v-model="search"
        type="text"
        class="search-input"
        placeholder="Search Claude Code commands, flags, slash commands…"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
      >
      <span class="search-count">{{ totalMatches }} result{{ totalMatches === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="filteredSections.length === 0" class="no-results">
      No matches for "<span class="hl">{{ search }}</span>".
    </div>

    <section v-for="section in filteredSections" :key="section.id" class="cc-section">
      <button class="section-header" type="button" @click="toggle(section.id)">
        <icon-mdi-chevron-right
          class="chevron"
          :class="{ open: isOpen(section.id) }"
        />
        <span class="section-title">{{ section.title }}</span>
        <span class="section-badge">{{ section.entries.length }}</span>
      </button>

      <div v-show="isOpen(section.id)" class="section-body">
        <div v-for="(entry, i) in section.entries" :key="i" class="entry">
          <div class="entry-top">
            <code class="entry-command">{{ entry.command }}</code>
            <button
              class="copy-btn"
              type="button"
              title="Copy to clipboard"
              @click="copyCommand(entry.command)"
            >
              <icon-mdi-content-copy />
            </button>
          </div>
          <div class="entry-desc">
            {{ entry.description }}
          </div>
          <div v-if="entry.example" class="entry-example">
            <span class="example-label">example</span>
            <code>{{ entry.example }}</code>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped lang="less">
@bg: #041a1a;
@panel: #031212;
@accent: #00d4c8;
@accent-soft: rgba(0, 212, 200, 0.12);
@border: #0a3a3a;
@text: #e0f0f0;
@muted: #6f9f9b;
@mono: 'Courier New', 'Courier', ui-monospace, monospace;

.cc-memo {
  max-width: 980px;
  margin: 0 auto;
  width: 100%;
  color: @text;
  background: @bg;
}

.search-bar {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 20px;
  background: @panel;
  border: 1px solid @border;
  border-radius: 6px;
  box-shadow: 0 0 10px rgba(0, 212, 200, 0.08);

  .search-icon {
    color: @accent;
    font-size: 20px;
    flex-shrink: 0;
  }

  .search-input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: @text;
    font-size: 15px;
    font-family: @mono;

    &::placeholder {
      color: @muted;
    }
  }

  .search-count {
    color: @muted;
    font-size: 12px;
    font-family: @mono;
    white-space: nowrap;
  }

  &:focus-within {
    border-color: @accent;
    box-shadow: 0 0 8px rgba(0, 212, 200, 0.45);
  }
}

.no-results {
  color: @muted;
  text-align: center;
  padding: 40px 0;
  font-family: @mono;

  .hl {
    color: @accent;
  }
}

.cc-section {
  margin-bottom: 14px;
  border: 1px solid @border;
  border-radius: 6px;
  overflow: hidden;
  background: @panel;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 16px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: @accent;
  font-family: @mono;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  text-align: left;
  transition: background 0.15s ease, text-shadow 0.15s ease;

  &:hover {
    background: @accent-soft;
    text-shadow: 0 0 8px @accent;
  }

  .chevron {
    flex-shrink: 0;
    transition: transform 0.2s ease;
    transform: rotate(0deg);

    &.open {
      transform: rotate(90deg);
    }
  }

  .section-title {
    flex: 1;
  }

  .section-badge {
    font-size: 12px;
    font-weight: 500;
    color: @bg;
    background: @accent;
    border-radius: 999px;
    padding: 1px 9px;
  }
}

.section-body {
  border-top: 1px solid @border;
  padding: 8px 12px 12px;
}

.entry {
  padding: 12px 8px;

  & + .entry {
    border-top: 1px solid fade(@border, 60%);
  }
}

.entry-top {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.entry-command {
  flex: 1;
  font-family: @mono;
  font-size: 14px;
  color: @accent;
  background: #020d0d;
  border: 1px solid @border;
  border-radius: 4px;
  padding: 7px 10px;
  word-break: break-word;
  white-space: pre-wrap;
}

.copy-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  background: transparent;
  border: 1px solid @border;
  border-radius: 4px;
  color: @accent;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.15s ease;

  &:hover {
    background: @accent;
    color: @bg;
    box-shadow: 0 0 8px rgba(0, 212, 200, 0.55);
  }
}

.entry-desc {
  margin-top: 8px;
  color: @text;
  opacity: 0.85;
  font-size: 14px;
  line-height: 1.45;
}

.entry-example {
  margin-top: 8px;
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;

  .example-label {
    font-family: @mono;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: @muted;
  }

  code {
    font-family: @mono;
    font-size: 13px;
    color: @muted;
    background: #020d0d;
    border: 1px dashed @border;
    border-radius: 4px;
    padding: 4px 8px;
    word-break: break-word;
    white-space: pre-wrap;
  }
}
</style>
