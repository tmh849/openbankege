import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

if (!existsSync('.env')) {
  const secret = () => randomBytes(32).toString('base64url')
  const env = readFileSync('.env.example', 'utf8')
    .replaceAll('CHANGE_ME', secret()).replace('GENERATE_SECRET', secret())
  writeFileSync('.env', env, { flag: 'wx', mode: 0o600 })
}
