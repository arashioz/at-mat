import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const disabledFeatures = [
  'shell_tool', 'unified_exec', 'shell_snapshot', 'shell_snapshot_v2', 'apps', 'plugins', 'hooks', 'browser_use', 'browser_use_external', 'computer_use',
  'multi_agent', 'multi_agent_v2', 'memories', 'goals', 'tool_search', 'skill_mcp_dependency_install',
];

export async function kitchenCodex(executable: string, model: string, instructions: string, input: string, schema: object) {
  const directory = await mkdtemp(join(tmpdir(), 'atmat-kitchen-'));
  try {
    const schemaFile = join(directory, 'reply.json');
    await writeFile(schemaFile, JSON.stringify(schema), { mode: 0o600 });
    const args = [
      '--no-daemon', '-a', 'never', 'exec', '--ephemeral', '--ignore-user-config', '--ignore-rules',
      '--skip-git-repo-check', '--sandbox', 'read-only', '--model', model, '--json', '--output-schema', schemaFile,
      '-c', 'web_search="disabled"', '-c', 'project_doc_max_bytes=0', '-c', 'model_reasoning_effort="low"',
      '-c', `developer_instructions=${JSON.stringify(instructions)}`,
      ...disabledFeatures.flatMap(feature => ['--disable', feature]), '-',
    ];
    // The local CLI uses its own login. The child never inherits the backend environment.
    const env = Object.fromEntries(['HOME', 'PATH', 'LANG', 'LC_ALL', 'TMPDIR', 'USER'].map(key => [key, process.env[key]]));
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = execFile(executable, args, { cwd: directory, env, timeout: 35000, maxBuffer: 512 * 1024, killSignal: 'SIGKILL' },
        (error, output) => error ? reject(new Error('Codex CLI did not complete')) : resolve(output));
      child.stdin?.on('error', () => { /* An early CLI exit is reported by execFile. */ });
      child.stdin?.end(input);
    });
    const events = stdout.trim().split('\n').map(line => JSON.parse(line) as { type: string; item?: { type: string; text?: string } });
    const items = events.filter(event => event.type === 'item.completed').flatMap(event => event.item ? [event.item] : []);
    if (!events.some(event => event.type === 'turn.completed') ||
        items.some(item => /command|file_change|tool_call|mcp|web_search|collab/.test(item.type))) throw new Error('Unexpected Codex CLI turn');
    const reply = items.filter(item => item.type === 'agent_message').at(-1)?.text;
    if (!reply) throw new Error('Missing Codex CLI reply');
    return reply;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
