import type { EngineInterface, Register } from 'claude-code'

// The collector listens on this machine only; the office's hooks reach it at the same address.
const OFFICE_URL = 'http://127.0.0.1:8420'
const INBOX_URL = `${OFFICE_URL}/mod/inbox`
const POLL_MS = 2_000
const REQUEST_TIMEOUT_MS = 3_000
// Written by the office installer, readable only by you: the same token the activity hooks send.
const ACTIVITY_HEADER_FILE = '.orquestra-office/activity.header'
const AUTHORIZATION_LINE = /^Authorization:\s*(Bearer\s+\S+)\s*$/m
const SLASH_COMMAND = /^\/([\w:.-]+)(?:\s+([\s\S]*))?$/

type Engine = EngineInterface
type InboxAnswer = { messages?: unknown }

async function homeOf($: Engine): Promise<string | undefined> {
  return (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
}

async function authorizationOf($: Engine): Promise<string | null> {
  const home = await homeOf($)
  if (!home) return null
  const header = await $.fs.read(`${home}/${ACTIVITY_HEADER_FILE}`).catch(() => '')
  return AUTHORIZATION_LINE.exec(String(header))?.[1] ?? null
}

const textsOf = (answer: InboxAnswer): string[] =>
  Array.isArray(answer.messages) ? answer.messages.filter((text): text is string => typeof text === 'string' && text.trim() !== '') : []

// A message that is a slash command runs as one, such as /model or /effort; anything else enters the running turn.
async function deliver($: Engine, text: string): Promise<void> {
  const [, command = '', args = ''] = SLASH_COMMAND.exec(text.trim()) ?? []
  if (command) {
    await $.command.run({ command, args })
    return
  }
  await $.prompt.submit({ text, wait: false })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    if (!e.isInteractive) return started
    const authorization = await authorizationOf($)
    if (!authorization) return started
    const sessionId = await $.session.id()
    let isAsking = false

    $.clock.every(POLL_MS, async () => {
      if (isAsking) return
      isAsking = true
      try {
        const answer = await $.http.fetch(INBOX_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authorization },
          body: JSON.stringify({ session_id: sessionId }),
          timeoutMs: REQUEST_TIMEOUT_MS,
        })
        if (!answer.ok) return
        for (const text of textsOf(JSON.parse(answer.text) as InboxAnswer)) await deliver($, text)
      } catch {
        // The office is closed or restarting: the next tick asks again, and the session goes on untouched.
      } finally {
        isAsking = false
      }
    })
    return started
  })
}
