#!/usr/bin/env node
// Condenses a Claude Code session log, with its subagents, into a readable digest on stdout.
// Usage: node session-digest.mjs <session-id | path/to/session.jsonl>
// shortcut: the log format is internal to Claude Code and may change; unknown records are skipped, and an empty digest is an error.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

const fail = (message) => { console.error(message); process.exit(1); };

const redact = (text) => text
  .replace(/\b(?:sk-|ghp_|gho_|github_pat_|xox[a-z]-|AKIA|eyJ)[\w.-]{10,}/g, '[redacted]')
  .replace(/\b(\w*(?:password|passwd|secret|token|api[_-]?key)\w*["']?\s*[=:]\s*["']?)[^\s"',;&]{4,}/gi, '$1[redacted]')
  .replace(/(:\/\/[^\s:/@]+:)[^\s@/]+@/g, '$1[redacted]@')
  .replace(/\b(Bearer\s+)[\w.~+/-]{8,}=*/gi, '$1[redacted]');

const cut = (value, max) => {
  const text = redact(String(value ?? '')).replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max)}… (+${text.length - max})` : text;
};

const textOf = (content) => typeof content === 'string'
  ? content
  : (Array.isArray(content) ? content : []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');

function locate(arg) {
  if (arg.endsWith('.jsonl')) return existsSync(arg) ? arg : fail(`No such file: ${arg}`);
  if (!/^[\w-]+$/.test(arg)) fail(`Not a session id: ${arg}`);
  const root = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects');
  if (!existsSync(root)) fail(`No session logs in ${root}`);
  return readdirSync(root).map((dir) => join(root, dir, `${arg}.jsonl`)).find(existsSync)
    ?? fail(`Session ${arg} not found in ${root}`);
}

function parse(file) {
  const lines = [], usage = new Map(), calls = new Map(), names = new Map(), seen = new Set(), times = [];
  let errors = 0, lastText = '';
  for (const raw of readFileSync(file, 'utf8').split('\n')) {
    let record;
    try { record = JSON.parse(raw); } catch { continue; } // the last line of a live log may be half-written
    if (record.type !== 'user' && record.type !== 'assistant') continue;
    if (seen.has(record.uuid)) continue;
    if (record.uuid) seen.add(record.uuid);
    if (record.timestamp) times.push(Date.parse(record.timestamp));
    const at = (record.timestamp ?? '').slice(11, 19);
    const { content, id, usage: used } = record.message ?? {};
    if (record.type === 'assistant') {
      if (used) usage.set(id, used);
      for (const block of Array.isArray(content) ? content : []) {
        if (block.type === 'text' && block.text.trim()) {
          lastText = block.text;
          lines.push(`${at} CLAUDE: ${cut(block.text, 700)}`);
        }
        if (block.type === 'tool_use') {
          const input = block.input ?? {};
          if (block.name === 'SubagentHandback' && input.message) lastText = input.message;
          const target = input.command ?? input.file_path ?? input.pattern ?? input.skill
            ?? (input.subagent_type ? `${input.subagent_type}: ${input.description}` : JSON.stringify(input));
          const key = `${block.name} ${JSON.stringify(input)}`;
          calls.set(key, { count: (calls.get(key)?.count ?? 0) + 1, label: `${block.name} ${cut(target, 160)}` });
          names.set(block.id, block.name);
          lines.push(`${at}   ${block.name} ${cut(target, 160)}`);
        }
      }
      continue;
    }
    for (const block of Array.isArray(content) ? content : []) {
      if (block.type !== 'tool_result' || !block.is_error) continue;
      errors += 1;
      lines.push(`${at}   ERROR in ${names.get(block.tool_use_id) ?? 'tool'}: ${cut(textOf(block.content), 500)}`);
    }
    if (record.isCompactSummary) lines.push(`${at} [context was compacted here]`);
    else if (!record.isMeta && textOf(content).trim()) {
      const kind = record.origin?.kind ?? 'human';
      lines.push(`${at} ${kind === 'human' ? 'PERSON' : `[${kind}]`}: ${cut(textOf(content), kind === 'human' ? 2000 : 300)}`);
    }
  }
  const spent = [...usage.values()];
  const context = spent.map((u) => (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0));
  const minutes = times.length ? ((times.reduce((a, b) => Math.max(a, b)) - times.reduce((a, b) => Math.min(a, b))) / 60000).toFixed(1) : '?';
  const total = [...calls.values()].reduce((sum, c) => sum + c.count, 0);
  return {
    lines, lastText,
    stats: `${minutes} min elapsed, ${spent.length} model turns, ${total} tool calls, ${errors} errors, `
      + `${spent.reduce((sum, u) => sum + (u.output_tokens ?? 0), 0)} output tokens, peak context ${context.reduce((a, b) => Math.max(a, b), 0)}`,
    repeats: [...calls.values()].filter((c) => c.count >= 3).map((c) => `  repeated ${c.count}×: ${c.label}`),
  };
}

const arg = process.argv[2] ?? fail('Usage: node session-digest.mjs <session-id | path/to/session.jsonl>');
const file = locate(arg);
const main = parse(file);
if (!main.lines.length) fail(`Nothing readable in ${file}. The log format may have changed.`);

console.log(`# Session ${basename(file, '.jsonl')}\nlog: ${file}\n${main.stats}`);
if (main.repeats.length) console.log(main.repeats.join('\n'));
console.log(`\n## Timeline\n${main.lines.join('\n')}`);

const agentsDir = join(file.slice(0, -'.jsonl'.length), 'subagents');
const logs = existsSync(agentsDir) ? readdirSync(agentsDir, { recursive: true }).filter((f) => f.endsWith('.jsonl')).sort() : [];
if (logs.length) console.log('\n## Agents');
for (const log of logs) {
  const path = join(agentsDir, log);
  const metaPath = path.replace(/\.jsonl$/, '.meta.json');
  let meta = {};
  try { meta = JSON.parse(readFileSync(metaPath, 'utf8')); } catch { /* an agent without metadata is still worth showing */ }
  const agent = parse(path);
  console.log(`\n### ${meta.agentType ?? 'agent'}: ${cut(meta.description, 120)}\nlog: ${path}\n${agent.stats}`);
  for (const line of [...agent.repeats, ...agent.lines.filter((l) => l.includes('  ERROR in '))]) console.log(line);
  console.log(`  final reply: ${cut(agent.lastText, 1500)}`);
}
