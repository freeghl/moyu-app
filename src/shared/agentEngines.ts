import type { AgentEngine } from './agent'

export function blankEngine(): AgentEngine {
  return {
    id: '', name: '', kind: 'cli', command: '', args: [], input: 'stdin', env: [],
    profile: '', body: '{"prompt":"{prompt}"}', output: 'text', field: ''
  }
}

function template(id: string, name: string, args: string[], field = ''): AgentEngine {
  return { ...blankEngine(), id, name, command: id, args, output: field ? 'stream' : 'text', field }
}

function agyArgs(mode: 'plan' | 'auto' | 'accept-edits', extra: string[] = []) {
  return ['--input-format', 'stream-json', '--output-format', 'stream-json', '--disable-slash-commands', '--mode', mode, ...extra]
}

const claudeStreamArgs = ['--output-format', 'stream-json', '--verbose', '--include-partial-messages']

export const templates: AgentEngine[] = [
  template('claude', 'Claude Code', ['-p', '--safe-mode', '--tools', '', '--no-session-persistence', ...claudeStreamArgs], 'result'),
  template('codex', 'Codex', ['exec', '--ignore-user-config', '--skip-git-repo-check',
    '--sandbox', 'read-only', '--disable', 'shell_tool', '--disable', 'unified_exec', '--json', '--output-last-message', '{output}', '-']),
  template('gemini', 'Gemini CLI', ['-p', '请按标准输入中的要求作答', '--approval-mode', 'plan', '-o', 'stream-json'], 'response'),
  { ...template('agy', 'Antigravity', agyArgs('plan'), 'result.response'), input: 'agy', output: 'stream' },
  template('opencode', 'OpenCode', ['run', '--pure', '--agent', 'plan', '--format', 'json'], 'part.text'),
  // 内部 id 保持 workbuddy 以兼容已保存的数据；实际调用 CodeBuddy CLI（codebuddy）
  { ...template('workbuddy', 'CodeBuddy', ['-p', '--permission-mode', 'plan', '--tools', '', '--no-session-persistence', ...claudeStreamArgs], 'result'), command: 'codebuddy' }
]

export function projectArgs(id: string) {
  switch (id) {
    case 'agy': return agyArgs('auto', ['--dangerously-skip-permissions'])
    case 'claude': return ['-p', '--permission-mode', 'bypassPermissions', '--dangerously-skip-permissions', '--no-session-persistence', ...claudeStreamArgs]
    case 'codex': return ['exec', '--skip-git-repo-check', '--sandbox', 'danger-full-access',
      '--json', '--output-last-message', '{output}', '-']
    case 'gemini': return ['-p', '请按标准输入中的要求执行', '--approval-mode', 'yolo', '-o', 'stream-json']
    case 'opencode': return ['run', '--pure', '--format', 'json']
    case 'workbuddy': return ['-p', '--permission-mode', 'bypassPermissions', '--dangerously-skip-permissions', '--no-session-persistence', ...claudeStreamArgs]
    default: throw Error('未知内置工具')
  }
}
