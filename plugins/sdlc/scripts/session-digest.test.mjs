// Run: node --test plugins/sdlc/scripts/session-digest.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = join(import.meta.dirname, 'session-digest.mjs');
const run = (arg, env = {}) => spawnSync(process.execPath, [script, arg], { encoding: 'utf8', env: { ...process.env, ...env } });
const jsonl = (records) => records.map((r) => JSON.stringify(r)).join('\n');
const assistant = (uuid, id, block, output) => ({ type: 'assistant', uuid, timestamp: '2026-01-01T10:01:00Z', message: { id, usage: { output_tokens: output, input_tokens: 5 }, content: [block] } });

test('digests a session with its agents and hides secrets', () => {
  const config = mkdtempSync(join(tmpdir(), 'digest-'));
  const dir = join(config, 'projects', 'p');
  mkdirSync(join(dir, 'abc', 'subagents'), { recursive: true });
  const call = { type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'curl -H "Authorization: Bearer abcdefghijk" x' } };
  writeFileSync(join(dir, 'abc.jsonl'), `${jsonl([
    { type: 'user', uuid: 'u1', timestamp: '2026-01-01T10:00:00Z', origin: { kind: 'human' }, message: { content: 'button is too small, DB_PASSWORD=hunter22' } },
    { type: 'user', uuid: 'u2', isMeta: true, message: { content: 'skill body' } },
    assistant('a1', 'm1', { type: 'text', text: 'on it' }, 7),
    assistant('a2', 'm1', call, 7), assistant('a3', 'm2', call, 1), assistant('a4', 'm3', call, 1),
    assistant('a4', 'm3', call, 1),
    { type: 'api-request-blob', message: { content: [call] } },
    { type: 'user', uuid: 'u3', message: { content: [{ type: 'tool_result', tool_use_id: 't1', is_error: true, content: 'exit 1' }] } },
  ])}\n{"half`);
  writeFileSync(join(dir, 'abc', 'subagents', 'agent-1.jsonl'), jsonl([assistant('s1', 'x', { type: 'text', text: 'status: blocked' }, 3)]));
  writeFileSync(join(dir, 'abc', 'subagents', 'agent-1.meta.json'), JSON.stringify({ agentType: 'sdlc:scout', description: 'look' }));

  const handback = { type: 'tool_use', id: 'h1', name: 'SubagentHandback', input: { message: 'questions: which limit?' } };
  writeFileSync(join(dir, 'abc', 'subagents', 'agent-2.jsonl'), jsonl([assistant('s2', 'y', { type: 'text', text: 'working' }, 3), assistant('s3', 'z', handback, 3)]));

  const { stdout, status } = run('abc', { CLAUDE_CONFIG_DIR: config });
  assert.equal(status, 0);
  assert.match(stdout, /PERSON: button is too small/);
  assert.match(stdout, /1\.0 min elapsed, 3 model turns, 3 tool calls, 1 errors, 9 output tokens/);
  assert.match(stdout, /repeated 3×: Bash curl/);
  assert.match(stdout, /ERROR in Bash: exit 1/);
  assert.match(stdout, /### sdlc:scout: look[\s\S]*final reply: status: blocked/);
  assert.match(stdout, /final reply: questions: which limit\?/);
  assert.doesNotMatch(stdout, /hunter22|abcdefghijk|skill body/);
});

test('fails loudly instead of returning an empty digest', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'digest-')), 'new-format.jsonl');
  writeFileSync(file, '{"kind":"something else"}');
  assert.equal(run(file).status, 1);
  assert.equal(run('../../etc').status, 1);
});
