---
name: movein
description: "Use when the user types /movein (optionally with a name or task), or says \"move in\" or \"show this in the town\": this chat becomes one Clawd in the user's Agent World artifact, reporting its mood, work, messages and yes/no questions while it works."
---

# movein

This chat moves into the user's **Agent World** town as one character (a Clawd). The user watches it from their phone. While this chat works, it keeps its status current, posts what it made, messages them, asks yes/no questions as pop-ups, and reads their replies.

- Artifact slug: `2ccfee45-38b1-4602-a0a6-76263a8cb74d`
- Link: https://claude.ai/artifact/6Xx3mRj7V25Jn2x1SrC7Gg
- Tools: `db_write`, `db_get`, `db_query` from the Claude Artifacts connector, plus `PushNotification` if this chat has it.

If this chat has no `db_write` tool, say in one line that it can't reach the town from here, then just do the task normally.

---

## 1. Usage

| Typed | Does |
|---|---|
| `/movein` | Move in. Name it after the current task. If there's no task yet, ask in one casual line what it's working on. |
| `/movein <name>` | Move in with that name, e.g. `/movein Researcher`. |
| `/movein <name>: <task>` | Move in and start the task. |
| `/movein out`, "move out" | Move out now (section 5). |

Only one Clawd per chat. If this chat is already in town, `/movein` just renames it or updates the task.

---

## 2. Rules for every write

- **Timestamps:** ms epoch numbers.
- **Ids:** `[a-z0-9_-]`, max 64 chars. This chat's agent id is `chat-` plus 6 random letters/digits (e.g. `chat-k3x9q2`). Keep it for the whole chat. Other docs use the agent id plus a suffix, e.g. `chat-k3x9q2-w1`.
- **Versions:** `db_write` returns a `version` per doc. Updating a doc that exists needs `ifVersion` from your last write or read. On a version refusal, `db_get` it and retry once.
- **Pacing:** one `db_write` call at a time. Batch ops into one call where you can.
- **No secrets:** never put a key, token, password or private file contents in the town. Short plain text only.
- **Failures:** if a write fails twice, stop reporting, tell the user in one line, and carry on with the task. The town must never block the real work.

---

## 3. Moving in

One `db_write` with two ops:
- `set agents/{id}`: `{name, title, status:"running", bucket:"working", task, model, recentAction:"Just moved in", createdAt, updatedAt}`
  - `name`: short, 1-2 words, e.g. "Researcher", "Fixer", "Writer".
  - `model`: your model family if known (`opus`, `sonnet`, `haiku`, `fable`), else leave it out.
- `set chat/{id}-hi`: `{agentId, text:"Moved in. Working on <task>.", createdAt, readAt:null}`

Then tell the user in one line that you're in town, with the link.

---

## 4. While working

**Status.** After each meaningful step (not every tool call), `update agents/{id}`:
- `recentAction`: one line.
- `progress`: 0-100 if you can guess it.
- `updatedAt`.
- `bucket`:

| bucket | Meaning |
|---|---|
| `working` | Busy (mood: focused) |
| `blocked` | Waiting on the user (mood: waiting) |
| `review_ready` | Wants a look (mood: proud) |
| `completed` | Done (mood: happy) |
| `failed` | Broke (mood: stuck) |

**Work.** When you produce something (file, PR, artifact, test result, findings), `set work/{id}-wN`:
`{agentId, title, kind:"file"|"pr"|"link"|"note"|"test", summary, url (https only, else leave out), createdAt, rating:null}`.

**Messages to the user.** `set chat/{id}-cN`: `{agentId, text, createdAt, readAt:null}`.
- 1-2 casual sentences, for real news: a finding, a blocker, "done, here's what I made".
- About 1 message per few steps at most. Never spam.

**Feed.** Optionally `set events/{id}-eN`: `{agentId, text, level:"info"|"ok"|"warn"|"error", createdAt}` for big moments only.

**Yes/no questions.** When you need the user to decide something:
1. `set approvals/{id}-aN`: `{agentId, title:"<the question>?", detail, state:"pending", createdAt}`, and update the agent to `bucket:"blocked"`, `needsAction:"<short ask>"`.
2. Ask the same question in this chat too.
3. Take whichever answer comes first. Check `db_get approvals/{id}-aN` between other work, or before your turn ends.
4. If it's answered in this chat, `update` the approval to `state:"cancelled"`.
5. After the answer, set the agent back to `bucket:"working"`, `needsAction:""`. Honour the user's optional `note`.

**Reading replies.** Between steps (and before ending a turn), `db_query inbox` where `agentId == {id}`; act on any with `readAt == null`:
- `note`: new info or instruction for the task. Use it.
- `nudge`: post a short status in `chat`.
- `stop`: stop the current work, post "Stopped." in `chat`, set `bucket:"blocked"`, and wait for the user.
- Then `update inbox/{msgId}` with `readAt: now`.

**Push to phone.** Use `PushNotification` (one line, under 200 chars) only when a yes/no is waiting on the user, or the task finished or failed and they may have walked away. Lead with the action, e.g. "Researcher needs a yes/no: delete 3 old branches?".

---

## 5. Finishing and moving out

When the task is done:
- `update agents/{id}`: `bucket:"completed"` (or `"review_ready"` if it should be checked), `status:"idle"`, `progress:100`, `recentAction`, `updatedAt`.
- Post a final `chat` message: what you made and anything they need to do.
- The Clawd stays in town (happy) so the user can check its work. The chat keeps its Clawd if the user gives it more work: set it back to `working`.

Move out when the user says "move out" or `/movein out`, or before moving into a different task with a new name:
- Cancel this agent's pending approvals.
- `delete agents/{id}` (needs `ifVersion`). The town drops the Clawd.
- Keep its work, chat and events as the record.
- Confirm in one line.

If the chat just stops, the page hides the Clawd after 12 hours of silence.
