import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { diagrams, captures } from './figures.mjs';
import { renderGuide } from './guide.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = '0.11.0';
const ref = `v${version}`;
const github = 'https://github.com/cloudboy-jh/compi';
const repository = `${github}/blob/${ref}`;
const read = async name => (await readFile(join(root, name), 'utf8')).replace(/\r\n/g, '\n');
const snapshot = name => read(`content/${version}/${name}`);
const [index, raw, usage, configuration, installation, workflow] = await Promise.all([
  read('index.html'), snapshot('cli.json'), snapshot('USAGE.md'), snapshot('CONFIGURATION.md'),
  snapshot('INSTALLATION.md'), read('content/guides/AGENT_WORKFLOW.md'),
]);
const catalogue = JSON.parse(raw);
assert.equal(catalogue.version, version);
const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const code = text => `<pre><code>${escape(text)}</code></pre>`;
const markdown = text => marked.parse(text, { gfm: true, async: false });
const note = (title, text) => `<div class="notice"><strong>${title}</strong><p>${text}</p></div>`;

// Keep long-tail searches useful without putting the entire manual in each chapter.
const manuals = [];
for (const [name, text] of Object.entries({ USAGE: usage, CONFIGURATION: configuration, INSTALLATION: installation, AGENT_WORKFLOW: workflow })) {
  for (const part of text.split(/^## /m)) {
    const [heading, ...body] = part.split('\n');
    const anchor = heading.startsWith('# ') ? '' : '#' + heading.toLowerCase().replace(/[^\w -]/g, '').replaceAll(' ', '-');
    manuals.push({ chapter: `Release manual · ${name}.md`, label: heading.replace(/^# /, ''),
      href: `${repository}/docs/user/${name}.md${anchor}`, text: body.join(' ').toLowerCase() });
  }
}
const source = (name, heading) => {
  const match = manuals.find(item => item.label === heading && item.chapter.endsWith(`${name}.md`));
  assert(match, `Missing ${name} heading: ${heading}`);
  return `<a class="source-link" href="${match.href}">${escape(heading)} ↗</a>`;
};
const files = () => source('USAGE', 'Files and projects in the terminal');
const cli = () => source('USAGE', 'Command-line workspace control');
const settings = heading => source('CONFIGURATION', heading);
const chapter = (id, title, lead, body, ...links) => ({
  id, title, content: `<p class="section-lead">${lead}</p>\n${markdown(body)}
    <div class="manual-links">Full reference: ${links.join(' · ')}</div>`,
});

const groups = [
  ['Workspaces and tabs', ['workspace', 'tab', 'group']],
  ['Panes and windows', ['pane', 'split', 'layout', 'window']],
  ['Terminals', ['run', 'attach', 'detach']],
  ['Chats and threads', ['chat', 'threads']],
  ['Files and review', ['files', 'edit', 'notes', 'diff', 'review']],
  ['Browser, settings and monitor', ['browse', 'settings', 'monitor']],
  ['Palette and other apps', ['command', 'screenshot']],
  ['Compi', ['theme', 'update', 'changes', 'help']],
];
const unique = new Set(catalogue.entries.map(entry => entry.command));
assert.deepEqual([...unique].sort(), groups.flatMap(([, commands]) => commands).sort(), 'Every command must be grouped');
function commandEntry(entry) {
  const name = [entry.command, entry.action].filter(Boolean).join(' ');
  const usage = entry.usage.split('\n').map(line => `compi ${line.trimStart().replace(/^compi /, '')}`).join('\n');
  return `<details class="cli-entry"><summary><code>compi ${escape(name)}</code><span>${escape(entry.summary)}</span></summary><div class="detail-body">${code(usage)}<p>${escape(entry.detail)}</p><h4>Example</h4>${code(entry.example)}</div></details>`;
}
const reference = groups.map(([label, commands]) => {
  const entries = catalogue.entries.filter(entry => commands.includes(entry.command));
  return `<details class="cli-group"><summary>${label} <small>${entries.length}</small></summary><div class="detail-body">${entries.map(commandEntry).join('\n')}</div></details>`;
}).join('\n');

const sections = [
  chapter('get-started', 'Get started', 'Open a project, run its tests and ask an agent for help in the next pane.', `
[Download Compi](/#downloads) or [skip to your first workspace](#your-first-workspace).

- **Windows x64:** Run Setup. For a portable install, extract the whole ZIP. WSL2 is optional.
- **macOS 14+ on Apple Silicon:** Drag Compi to Applications. Don’t run it from the disk image. Native Mac testing is incomplete.

${note('Before you open Compi', 'Windows builds are unsigned. The Mac app is ad-hoc signed, not notarized. Only for a trusted download, use <strong>More info → Run anyway</strong> on Windows or <strong>Privacy &amp; Security → Open Anyway</strong> on Mac if available. Keep system security enabled.')}

### Your first workspace

1. Open the palette with **Ctrl+Shift+P** (**Cmd+Shift+P** on Mac). Choose **New workspace**.
2. Add a folder in the sidebar. Open a **New terminal tab** in that project.
3. Choose **Split right**, then **New chat**. Ask “How do I run one test in this project?”
4. Try the command in the first terminal. Open [Changes](/guide/files.html) after an edit.

No agent listed? Check **Settings → Agents** or run your preferred CLI in the split.

${captures.first}

### Split from the command line

${code('compi split --right\ncompi --json pane list')}
`, source('INSTALLATION', 'Installation'), settings('Shell (Windows)')),

  chapter('workspaces', 'Workspaces and panes', 'A workspace holds tabs. Split a tab to see several panes at once.', `
${diagrams.workspace}

### Move and arrange

- **Split right** or **Split down** opens a terminal in the current folder. From chat, you get another draft. Use \`compi split\` for a terminal.
- Drag **⋯** to an edge to split, the center to swap or another tab to move. **Esc** cancels.
- Group tabs to fold them under one label. Their programs keep running.

### Hide, close or end?

${diagrams.persistence}

| Action | Result |
| --- | --- |
| Hide a tab | Keeps programs running. Restore it from the palette. |
| Close a pane or tab | Ends its processes. Confirmation is off by default. |
| End process… | Asks first. Keeps the final screen. |

### Reconnect and recover

**Reconnect window** leaves shells running. After a daemon restart, showing a tab starts a fresh shell without previous output. Manually ended shells stay closed.
`, source('USAGE', 'Shell lifecycle and recovery'), source('USAGE', 'Scrolling'), settings('Closing tabs and panes')),

  chapter('projects', 'Projects and the sidebar', 'Projects group tabs and threads by folder. Home holds tabs outside saved projects.', `
### Add a project

Click the sidebar’s folder-plus button. Choose **Open folder** or **Clone from URL** (HTTPS or SSH). Adding a project doesn’t open a tab.

- **Ctrl+T** (**Cmd+T** on Mac) opens a shell or chat draft. Set the default in **Settings → General → New tabs**.
- Hover a card to see its panes and living status: a mini spinner while work runs, a pulsing ring when input is needed, and soft halos when a turn completes or fails. Hover a project header for **+ Thread** or **>_ Terminal**.
- Shift-click or Ctrl/Cmd-click cards, then right-click to combine, group or move them.
- Use **Find file in project** to search the selected project.

### Navigate from the shell

| Command | Action |
| --- | --- |
| \`compi z\` | Filter visited folders in Bash, Zsh or PowerShell. Press Enter to switch. |
| \`compi tree\` | Browse from Bash or Zsh, then choose **Enter folder**. |

**Jump to project…** opens a new tab instead of changing the current directory.
`, settings('Projects'), files()),

  chapter('chat', 'Chat with agents', 'Choose New chat or run this in a Compi terminal:', `
${code('compi chat')}

Install OMP, Claude Code, Codex, OpenCode or Pi where the chat runs. Check **Settings → Agents** for Windows and WSL installations. Override the default with \`compi chat --agent pi\`.

### Agent setup

<details id="setup-omp"><summary>OMP</summary><div class="detail-body"><p>Run <code>compi chat --agent omp</code>. Open the model picker, choose <strong>Providers</strong> and sign in. Windows and WSL logins are separate by default.</p></div></details>
<details id="setup-claude"><summary>Claude Code</summary><div class="detail-body"><p>Run <code>compi chat --agent claude</code>. Use <code>/providers</code> to sign in with a Claude subscription or Anthropic Console.</p></div></details>
<details id="setup-codex"><summary>Codex</summary><div class="detail-body"><p>Run <code>compi chat --agent codex</code>. Use <code>/providers</code> to choose a ChatGPT account or API key.</p></div></details>
<details id="setup-opencode"><summary>OpenCode</summary><div class="detail-body"><p>Run <code>compi chat --agent opencode</code>. Choose a provider in <code>/providers</code> and use browser sign-in or an API key.</p></div></details>
<details id="setup-pi"><summary>Pi</summary><div class="detail-body"><p>Run <code>pi</code> in a terminal and sign in with <code>/login</code>. Then run <code>compi chat --agent pi</code> in a Compi shell. Pi runs tools without asking permission.</p></div></details>

- **Start:** Send the first message to turn a draft into a thread. **Open here** switches the draft to another view.
- **Return:** Open **Threads** in the palette. Double-click a sidebar title to keep your own name.

### Model, thinking and planning

Open the model picker above the composer. Drag the **Brain** slider to set thinking from **Off** through **Max** (seven levels). Effort rings stay in sync with your theme.

While the agent works, the **Thinking Rail** collapses and expands with chained step durations. Hover a step and use **Copy**. **Alt+P** toggles the docked **Plan Strip**. A color-coded ring shows context use.

### Read an agent’s reply

Click a file link to open it beside chat. Paths resolve in the thread’s folder, including worktrees and WSL. Ctrl/Cmd-click opens local files externally. SSH files stay in Compi.

Folded work-run pills show \`+N −M\` counts. Hover for file previews; click for a multi-file diff modal. Hover a message for **Copy** or **Edit**. Assistant turns show their duration.

Mermaid diagrams render offline once the code block closes. **Copy** keeps the source. Failed diagrams show the source and error.

**Ctrl+F** (**Cmd+F** on Mac) searches the conversation. **Ctrl+R** recalls past prompts with fuzzy matching. Scroll up during a busy thread and a **N new** pill jumps you back down.

**Retry** resends the original message. Reattach missing images. **⋯ → Export as Markdown** saves the conversation without model reasoning or tool output.

### Worktree threads

**Local** uses your checkout. **Worktree** creates a separate checkout on first send, from HEAD or a selected branch. **New thread in this worktree** shares that checkout. [Run two agents side by side](/guide/agents.html).

### Hand work to a thread

In a Git project:

${code('compi --json chat --folder . --prompt "Check the tests" --title "Test review" --background --worktree')}

Use the returned \`result.chat\` as \`ID\`. Acceptance doesn’t mean the work is done.

${code('compi --json threads status ID')}

[Thread commands](/guide/cli-reference.html#compi-threads) cover names, progress, stopping and export. Explicit model and thinking settings must pass validation before the first prompt is sent.
`, settings('Chat'), cli()),

  chapter('agents', 'Work with agents', 'Give two agents separate checkouts so they can edit the same repository independently.', `
${captures.agents}

### Run two agents in parallel

1. Open two [chat drafts](/guide/chat.html#worktree-threads) in one Git project.
2. Choose an agent and **Worktree** in each. Use **Local** instead if the agent needs your uncommitted changes.
3. Send each task. Include the path to any instructions. Opening a file doesn’t share it with the agent.

${diagrams.worktrees}

### From task to review

In each checkout, run the tests and inspect [Changes](/guide/files.html). Open the development server in a [Browser pane](/guide/browser.html). Turn on [notifications](/guide/notifications.html) to return when an agent needs input.

### Operate the workspace from the CLI

Agents that can run shell commands can use the same CLI you do. In a Compi shell, inspect the current pane and read its output:

${code('compi --json pane show\ncompi pane capture --scope scrollback --format text')}

\`compi run\` submits a command without waiting. Check its output before assuming success. [Target a pane and check exit codes](/guide/cli-reference.html#choose-the-exact-target).
`, source('AGENT_WORKFLOW', 'Work with agents'), cli()),

  chapter('files', 'Files, editing and review', 'Open Files with <code>compi files</code>. The shell keeps running underneath. Press Ctrl/Cmd+Shift+E to return.', `
### Edit and read Markdown

| Command | View |
| --- | --- |
| \`compi edit FILE\` | Edit the file. Ctrl/Cmd+S saves. |
| \`compi notes FILE\` | Read Markdown, including Mermaid and LaTeX. |

**Ctrl/Cmd+E** switches views without losing unsaved edits. Clicking a rendered task checkbox saves the **whole buffer**.

### Previews and file safety

Text over 1 MiB opens read-only. Highlighting stops above 512 KB. Animated images show the first frame. PDF, audio and video depend on the system web view.

### Diffs, staging and commits

Open **Changes** or run \`compi diff\` in a Git repository. Save first: the diff reads files on disk. Use \`compi diff HEAD~1\` to inspect a past commit.

${captures.review}

Stage files or hunks, enter a message and press **Ctrl/Cmd+Enter**. **Discard changes…** asks first and deletes untracked files you discard.

### Review what was committed

\`compi review\` lists commits since **Mark reviewed**, or the past seven days on first use. Click a commit for its diff. Use \`compi review list\` without a window.
`, files(), cli()),

  chapter('browser', 'Browser panes', 'Run your server, then open its address beside the terminal.', `
${code('compi browse localhost:3000')}

Replace 3000 with your port. Run \`compi browse\` without a URL for detected servers, recent sites and **Open a file…**.

- **Ctrl/Cmd+L** or **F6** focuses the address. Enter opens a URL or file path. Esc cancels.
- Closing the pane leaves a separate server running.
- Agents need their own browser tools to inspect or automate the page.

Windows requires WebView2. Native Mac browser and media previews haven’t been verified for this release.
`, settings('Dev servers'), files()),

  chapter('notifications', 'Status and notifications', 'Open Settings → Notifications. Needs attention is on by default. Finished alerts and sounds are off.', `
${diagrams.notifications}

### Choose where alerts appear

Override **Automatic** with **In-app only**, **System only** or **Both**. Set **Focused pane → Never** to silence the active pane.

Chats and supported programs report status. Terminal programs use OSC 7501. Ordinary output, failures, idle or working states and old reports on reconnect don’t trigger alerts.

### Set a sound for each event

Choose a cue for each event. **Play** previews it. **Send test** checks delivery using the Needs attention sound.

Import WAV or MP3 clips up to five seconds. Removing a clip leaves the original file untouched.

On Mac, run Compi from its app bundle and allow notifications when prompted. [Troubleshoot missing sounds](/guide/troubleshooting.html#a-notification-makes-no-sound).
`, source('USAGE', 'Program status'), settings('Notifications')),

  chapter('appearance', 'Appearance and settings', 'Open Settings with Ctrl/Cmd+, or jump straight to Appearance:', `
${code('compi settings appearance')}

Choose **System**, **Light** or **Dark**, then preview a theme. **Advanced → Terminal colors** overrides only the terminal palette.

- **Comfy** adds wider island gutters and deeper surface contrast. **Compact** uses edge-to-edge panes.
- **Fonts** controls terminal and file text sizes separately.
- **Ctrl+Alt+T** (**Cmd+Alt+T** on Mac) toggles light and dark.

### Keyboard shortcuts

In **Settings → Keyboard**, search by command or shortcut. Click a binding and press the new keys. Include Ctrl, Alt, Cmd or a function key so typing still reaches the terminal.

### Shell prompts

**Settings → Terminal → Shell prompt** uses Oh My Posh or Starship. Install it where the shell runs. On Windows, ConPTY renders full 24-bit ANSI colors in PowerShell prompts.
`, settings('Appearance and configuration'), settings('Motion'), settings('Tab details'), source('USAGE', 'Shell prompt')),

  chapter('monitor', 'Monitor', 'Inspect processes and resource use on the machine running your workspace.', `
${code('compi monitor')}

Choose the Windows host or a WSL2 distribution. Their process IDs and counters are separate. An SSH window monitors the remote host.

Select a process for history and related processes. **Open terminal** returns to its pane when available. **Quit…** and **Force quit…** confirm and recheck identity.

### Inspect from a shell

${code('compi monitor sources\ncompi --json monitor totals --history 5m\ncompi --json monitor list --group')}

Missing values don’t mean zero. Percentages skip totals that read zero so you don’t divide by zero.
`, files(), cli()),

  chapter('remote', 'Remote access', 'Connect over SSH to a host with a matching <code>compi-daemon</code> on its <code>PATH</code>.', `
${code('compi --connect USER@HOST:PORT')}

Use your SSH username, host and port. Authentication and host-key checks still apply.

Reconnect to the same instance to resume running shells. Files stay on the host. Copy important pasted images out of the remote cache: it evicts older uploads above 512 MiB or 4,096 files.
`, source('USAGE', 'Remote connections')),

  chapter('updates', 'Updates and repair', 'Save your work first. Updating to 0.11.0 restarts the local daemon and ends its shells and chats. Remote daemons keep running.', `
Open **Settings → Updates** or check from a terminal:

${code('compi update --check')}

Compi checks automatically. Automatic downloads are off by default. Installation requires your approval. Restarted shells open fresh without earlier output.

### Older Windows installs

[Run Compi ${version} Setup](${github}/releases/download/${ref}/Compi-${version}-Setup.exe) once if:

- On 0.9.9 or earlier, Updates stops at “Daemon-owned work changed since review”.
- You’re on 0.8.0 or 0.8.1, where updates can hang, or 0.3.0 or earlier, which needs a new update helper.

### Repair and removal

On Windows, select **Repair Compi** or run \`Compi-Setup.exe --repair\`. Default uninstall keeps workspaces, settings and custom themes. Select managed-data removal only if you want to delete them.

[Read the release notes](${github}/releases/tag/${ref}) before upgrading.
`, source('INSTALLATION', 'Updates'), source('INSTALLATION', 'Repair and removal')),

  chapter('troubleshooting', 'Troubleshooting', 'First check where the affected shell or chat runs: Windows, WSL, macOS or SSH.', `
### Windows cannot start a shell

Check **Settings → General → Shell**. For WSL, start your default WSL2 distribution. For portable installs, extract the whole ZIP. Otherwise try [Repair Compi](/guide/updates.html#repair-and-removal).

### A chat will not start

Check **Settings → Agents**. Install the agent in the selected environment.

### An agent cannot find compi

Run it in a Compi terminal or chat. Check whether WSL’s \`/etc/profile\` resets \`PATH\`. Outside Compi, [select an instance](/guide/cli-reference.html#choose-the-exact-target).

### A pane is disconnected or already attached

Choose **Reconnect window**. This won’t take another window’s attachment or restart an ended process. Check **Diagnostics** or \`compi --json pane show\`.

### A browser page will not load

Check the URL and server, then retry. Windows needs WebView2.

### A file changed outside Compi

Choose **Reload**, **Keep mine** or **Overwrite** carefully. Use **Recover unsaved edits…** before discarding changes.

### A notification makes no sound

Preview the event sound and check delivery, system volume and quiet modes. Use a system sound on Windows 10 or when Compi can’t detect Do Not Disturb. On Mac, check **Play sound for notifications**.

### Collect a useful bug report

[Report the issue](${github}/issues) with your version, OS, steps, expected result and actual result. Use **Copy diagnostics** and remove tokens and private paths.

Windows logs: \`doctor.log\`, \`installer.log\` and \`installer-msi.log\` in \`%LOCALAPPDATA%\\Compi\`. Update logs: \`.compi-update/update.log\` in the install folder.
`, source('INSTALLATION', 'Repair and removal'), settings('Notifications')),

  chapter('cli-reference', 'Command reference', `Browse ${catalogue.entries.length} commands and actions. Press / to search by name.`, `
${code('compi help\ncompi help pane\ncompi pane capture --help')}

Replace capitalized arguments such as \`ID\` and \`FILE\` with your own values.

${reference}

### Choose the exact target

Compi shells inherit their instance and pane. Outside Compi, use \`--instance NAME\` or \`--connect USER@HOST[:PORT]\` if several servers are running. Commands won’t start a missing daemon.

Use \`--workspace\`, \`--tab\`, \`--pane\` or \`--window\` with an ID. Ambiguous targets fail.

### Output and safety

Use \`--json\` in scripts. Capture never takes input control. **attach** requires an unattached terminal. **pane send --text** doesn’t press Enter. Send \`--key enter\` separately.

| Exit | Meaning |
| --- | --- |
| 0 | Success |
| 1 | Operation or transport failed |
| 2 | Invalid arguments |
| 3 | Missing or ambiguous target |
| 4 | Confirmation required or cancelled |
| 5 | Daemon or attachment unavailable |
| 6 | Revision, generation or lifetime conflict |
`, cli(), `<a href="${repository}/${catalogue.source}">CLI catalogue ↗</a>`),
];

const { pages, illustrations } = renderGuide({ sections, index, version, repository, catalogue, escape, manuals });
export const guideFiles = [...pages.keys(), ...illustrations];
const check = process.argv.includes('--check');
if (!check) await mkdir(join(root, 'guide'), { recursive: true });
for (const [name, content] of pages) {
  if (check) assert.equal(await read(name), content, `${name} is stale; run npm run build`);
  else await writeFile(join(root, name), content);
}
console.log(`${check ? 'Checked' : 'Generated'} ${sections.length} chapters and ${catalogue.entries.length} CLI entries for ${ref}.`);
