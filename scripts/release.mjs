import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { releaseNotes } from './release-notes.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const git = (...args) => execFileSync('git', args, {
  encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit']
}).trim()

function release() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const [type = 'patch', ...extra] = args.filter(arg => arg !== '--dry-run')
  const index = ['major', 'minor', 'patch'].indexOf(type)
  if (index < 0 || extra.length) throw new Error('用法：pnpm release [patch|minor|major] [--dry-run]')
  if (git('branch', '--show-current') !== 'develop') throw new Error('请切换到 develop 分支')
  if (git('status', '--porcelain')) throw new Error('请先提交或暂存到 stash，确保工作区干净')

  const source = readFileSync('package.json', 'utf8')
  const { version } = JSON.parse(source)
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('仅支持正式版本 x.y.z')
  const next = version.split('.').map(Number)
  next[index]++
  next.fill(0, index + 1)
  const tag = 'v' + next.join('.')
  const current = 'v' + version
  const remote = git('ls-remote', '--refs', 'origin', 'refs/heads/develop', 'refs/tags/' + current, 'refs/tags/' + tag)
  const refs = new Map(remote.split('\n').map(line => {
    const [sha, ref] = line.split(/\s+/)
    return [ref, sha]
  }))
  const base = refs.get('refs/heads/develop')
  if (!base || git('merge-base', base, 'HEAD') !== base) {
    throw new Error('请先同步 origin/develop，再重新发布')
  }
  if (git('tag', '--points-at', 'HEAD', current) && !refs.has('refs/tags/' + current)) {
    throw new Error(`上次发布尚未推送，请核对后执行 git push --atomic origin develop refs/tags/${current}`)
  }
  if (git('tag', '--list', tag) || refs.has('refs/tags/' + tag)) throw new Error(tag + ' 标签已存在')
  console.log(`develop · ${current} → ${tag}`)
  if (dryRun) {
    console.log(releaseNotes(tag, 'HEAD').plain)
    return console.log('预览完成，未修改文件或推送')
  }

  writeFileSync('package.json', source.replace(/("version"\s*:\s*")[^"]+"/, `$1${next.join('.')}"`))
  git('commit', '-m', tag, '--', 'package.json')
  git('tag', '-a', tag, '-m', tag)
  // 分支和本次标签一起更新，不推送其他本地标签。
  git('push', '--atomic', '--no-follow-tags', 'origin', 'refs/heads/develop', 'refs/tags/' + tag)
  console.log('已推送，查看构建和发布进度 https://github.com/freeghl/moyu-app/actions')
}

try {
  release()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
