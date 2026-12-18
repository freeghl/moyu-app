import type { AgentEngine } from '../../shared/agent'

export function validateEngine(input: AgentEngine): AgentEngine {
  const { kind, name, command, args, input: source, env, profile, body, output, field } = input
  if (typeof name !== 'string' || !name.trim() || !['cli','api','http'].includes(kind) ||
      !['text','json','stream'].includes(output) || typeof field !== 'string') throw Error('请检查名称、类型和输出协议')
  if (output === 'json' && !field.trim()) throw Error('请指定 JSON 结果字段，如 result')
  const base: AgentEngine = { id: input.id, name: name.trim(), kind, command: '', args: [], input: 'stdin',
    env: [], profile: '', body: '', output, field: field.trim() }
  if (kind === 'cli') {
    if (typeof command !== 'string' || !command.trim() || !Array.isArray(args) ||
        args.some(a => typeof a !== 'string' || a.includes('\0')) || !['stdin','argument','agy'].includes(source)) {
      throw Error('请选择程序，每个参数应为一个字符串')
    }
    if (args.some(a => a.includes('{prompt}')) !== (source === 'argument')) {
      throw Error('参数输入必须包含 {prompt}，标准输入请移除此占位符')
    }
    if (!Array.isArray(env) || env.some(key => typeof key !== 'string' || !/^[A-Za-z_]\w*(?:<-[A-Za-z_]\w*)?$/.test(key))) {
      throw Error('每行填写系统变量名或「目标变量<-来源变量」，不填实际值')
    }
    if (args.some(a => /--?(api[-_]?key|password|token|authorization)\b/i.test(a))) throw Error('请勿在参数中保存凭据')
    return { ...base, command: command.trim(), args, input: source, env }
  }
  if (typeof profile !== 'string' || !profile.trim()) throw Error('请选择全局 AI 配置')
  if (kind === 'http') {
    if (typeof body !== 'string' || !body.includes('{prompt}')) throw Error('请求体必须包含 {prompt}')
    const parsed = JSON.parse(body)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
        /"(api[-_]?key|authorization|token|password|secret)"\s*:/i.test(body)) throw Error('请提供不含密钥的 JSON 对象')
    return { ...base, body, profile }
  }
  return { ...base, profile }
}

export function httpBody(template: string, prompt: string): object {
  return JSON.parse(template, (_, v) => typeof v === 'string' ? v.replaceAll('{prompt}', () => prompt) : v)
}

export function extract(raw: string, field: string, optional = false): string {
  if (!field) return raw
  let item = JSON.parse(raw)
  for (const key of field.split('.')) {
    item = item != null && Object.hasOwn(item, key) ? item[key] : undefined
  }
  if (typeof item === 'string') return item
  if (item && typeof item === 'object') return JSON.stringify(item)
  if (optional) return ''
  throw Error('输出缺少字段 ' + field)
}

export function usesAgyStream(config: AgentEngine) {
  // Match copied templates too, including installations selected by absolute path.
  const index = config.args.indexOf('--input-format')
  return config.input === 'stdin' && config.output === 'stream' && config.field === 'result.response' &&
    index >= 0 && config.args[index + 1] === 'stream-json'
}

export function agyMessage(prompt: string) {
  return JSON.stringify({ event: 'user', message: { content: prompt } }) + '\n'
}

export function agyResponse(raw: string, observe?: (data: unknown) => void) {
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue
    const event = JSON.parse(line)
    if (event.event !== 'result') continue
    const result = event.result
    observe?.(result)
    if (result?.status !== 'SUCCESS' || typeof result.response !== 'string') {
      throw Error('Antigravity 执行失败：' + (result?.error?.message || result?.status || '无效结果'))
    }
    return result.response as string
  }
  throw Error('Antigravity 未返回最终结果')
}

export function expandArgs(args: string[], prompt: string, cwd: string, output: string) {
  return args.map(a => a.replace(/\{(prompt|cwd|output)\}/g, k =>
    k === '{prompt}' ? prompt : k === '{cwd}' ? cwd : output))
}

export function agentEnvironment(keys: string[], inherited: NodeJS.ProcessEnv) {
  const env = { ...inherited }
  for (const key of keys) {
    const [target, source = target] = key.split('<-')
    if (!Object.hasOwn(inherited, source) || inherited[source] === undefined) throw Error('未设置系统环境变量 ' + source)
    env[target] = inherited[source]
  }
  return env
}
