// Publish the production build (dist/) to the gh-pages branch, which GitHub Pages serves.
// The build output is committed on top of the previous gh-pages tip, so pushes stay fast-forward.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const BRANCH = 'gh-pages'

if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` first.')
  process.exit(1)
}

const gitRoot = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })

let remoteUrl = ''
try {
  remoteUrl = gitRoot(['remote', 'get-url', 'origin']).trim()
} catch {
  // handled below
}
if (!remoteUrl) {
  console.error('No git remote "origin" configured.')
  process.exit(1)
}

const hasRemoteBranch = (() => {
  try {
    gitRoot(['ls-remote', '--exit-code', '--heads', 'origin', BRANCH])
    return true
  } catch {
    return false
  }
})()

const scratch = mkdtempSync(path.join(tmpdir(), 'glass-clear-pages-'))
const work = path.join(scratch, 'worktree')

const run = (args) => execFileSync('git', args, { cwd: work, stdio: 'inherit' })

try {
  if (hasRemoteBranch) {
    gitRoot(['fetch', 'origin', BRANCH])
    try {
      gitRoot(['branch', '-D', BRANCH])
    } catch {
      // no stale local branch to remove
    }
    gitRoot(['worktree', 'add', '-b', BRANCH, work, `origin/${BRANCH}`])
  } else {
    gitRoot(['worktree', 'add', '--orphan', '-b', BRANCH, work])
  }

  for (const name of readdirSync(work)) {
    if (name !== '.git') rmSync(path.join(work, name), { recursive: true, force: true })
  }
  cpSync(dist, work, { recursive: true })
  writeFileSync(path.join(work, '.nojekyll'), '')

  run(['add', '-A'])
  let changed = false
  try {
    execFileSync('git', ['diff', '--cached', '--quiet'], { cwd: work, stdio: 'ignore' })
  } catch {
    changed = true
  }
  if (changed) {
    run(['commit', '-m', 'Deploy to GitHub Pages'])
  } else {
    console.log('Build output matches the current gh-pages tip; nothing new to commit.')
  }
  run(['push', 'origin', `HEAD:refs/heads/${BRANCH}`])
  console.log(`Published dist/ to the ${BRANCH} branch of ${remoteUrl}.`)
} finally {
  try {
    gitRoot(['worktree', 'remove', '--force', work])
  } catch {
    // worktree already gone
  }
  gitRoot(['worktree', 'prune'])
  rmSync(scratch, { recursive: true, force: true })
}
