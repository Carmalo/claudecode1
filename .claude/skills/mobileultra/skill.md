---
name: mobileultra
description: "Use when the user types /mobileultra followed by a task, or says \"go ultra\" on something: the main chat orchestrates a cloud-only team of subagents (haiku/sonnet/opus/fable), runs independent parts in parallel, and delivers one phone-friendly result."
---

# mobileultra

The main chat becomes the **orchestrator**. It splits the task, hands each part to a subagent (Agent tool) on the cheapest model that does that job well, runs independent parts in parallel, and delivers one clean result the user can check on their phone.

Typing `/mobileultra` (or saying "go ultra") **is the user explicitly asking for subagents and for the model picks below, fable included.**

---

## 0. Cloud only (hard rule)

The user is on their PHONE. Everything runs in the cloud workspace.

- **Use:** shell + file tools in the workspace, WebSearch / web-fetch, Agent, TaskCreate / TaskUpdate, artifact + docs tools, connectors, `add_repo` + git clone, SendUserFile.
- **Never use:** `list_computer_folders` / `request_computer_folder`, any `mcp__remote-devices__*` tool (device bridge, computer use, desktop built-in browser), Claude in Chrome, or local Mac paths / connected folders.
- If part of the task truly needs the Mac (e.g. an Xcode build, a file only on their computer), say so in one line, do every cloud part anyway, and list the Mac bit under "you need to do".
- Pass this rule to every subagent.

---

## 1. Start

1. Parse: `/mobileultra <task> [flags]`. Flags can sit anywhere in the message.
2. No task → ask in ONE casual line what they want done (e.g. "aight, what are we building?"), then stop.
3. One short line saying what's about to happen.
4. Make a task list (TaskCreate) with the pipeline stages so the user can watch progress on their phone. Tick stages off with TaskUpdate as they finish.
5. Unless `--no-world` is set, put the team in Agent World (section 10) as agents spawn.

---

## 2. Size the task

| Size | Looks like | Pipeline |
|---|---|---|
| Tiny | one-liner fix, quick answer, rename, small edit | Orchestrator does it directly. No agents. |
| Medium | one feature, one page, one script, one doc | Scout → Builder → Reviewer |
| Big | multi-file feature, new app/site, research + build, several parts | Full pipeline (section 4) |

Unsure between two sizes → pick the smaller one.

---

## 3. The team

Cheapest model that does each job well. Set `model` on every Agent call.

| Role | Model | Job |
|---|---|---|
| Scout | haiku | Fast recon: web search, read attached files, scan a cloned GitHub repo. Short report. |
| Architect | opus | Task + scout report → plan: numbered steps, which run in parallel, file ownership per step, risks. |
| Builder | sonnet | Does ONE plan step (code, writing, data). Several run in parallel, never on the same file. |
| Tester | sonnet | Runs the code / checks in the workspace. Pass/fail with exact errors. |
| Debugger | opus | Only on failure: finds the root cause and fixes it properly (no hacks that just silence the error). |
| Reviewer | opus | Fresh eyes on the FINAL result only. Never sees the build. Checks bugs, security, house rules, and that it does what the user asked. |
| Oracle | fable | LAST RESORT: only if opus failed the same problem twice, or `--max` is set. |

Agent tool notes:
- `subagent_type`: `general-purpose` for everyone; Scout may use `Explore` for pure repo/file recon.
- Parallel work: put all independent Agent calls in ONE message.
- When the next stage needs the result, set `run_in_background: false`.
- Subagents share the workspace filesystem. The architect's plan says who owns which file; give each builder only its own files.
- Never invent a subagent's result. Wait for it.

---

## 4. Full pipeline

1. **Scout** (haiku) → short recon report.
2. **Architect** (opus) → plan. Show the user the plan as a short numbered list (max ~6 lines), then keep going without waiting.
3. **Builders** (sonnet), in parallel, one per plan step. Dependent steps run in order.
4. **Tester** (sonnet) → pass/fail + exact errors. Skip if nothing is runnable (pure writing); the reviewer covers it.
5. **On failure:** Debugger (opus), max 2 rounds, re-test after each. Still failing → Oracle (fable), 1 round. Still failing → STOP and tell the user exactly what's broken, what was tried, and the error.
6. **Reviewer** (opus) gets ONLY: the original request, the house rules, and the final output (paths / artifact). Critical issues → back to a builder → quick re-test. Max 1 fix loop; minor issues go in the report.
7. **Deliver** (section 8).

---

## 5. Escalation

Ladder: **haiku → sonnet → opus → fable**

- Agent output bad (wrong, empty, ignored the job, broke a rule) → retry that job ONCE, one tier up.
- Never jump straight to fable unless `--max` is set or the oracle rule in step 5 kicks in.

---

## 6. Flags

| Flag | Effect |
|---|---|
| `--fast` | Every agent drops one tier (opus→sonnet, sonnet→haiku, haiku stays; oracle becomes opus). |
| `--max` | Architect and reviewer use fable. Beats `--fast` for those two. |
| `--plan` | Only scout + architect. Show the plan, then stop. Nothing gets built. |
| `--no-review` | Skip the reviewer. |
| `--quiet` | No questions, no AskUserQuestion, no approval pop-ups. Make sensible calls and list them under "calls I made". World chat still runs, but nothing waits on the user. |
| `--no-world` | Skip Agent World reporting (section 10). |

Without `--quiet`: ask only when a wrong guess would be expensive to redo, one short question max.

---

## 7. Subagent prompts

Subagents start COLD. Every prompt is self-contained:

```
ROLE: <Scout | Architect | Builder | Tester | Debugger | Reviewer | Oracle>
GOAL (user's words): <original task>
YOUR JOB: <the exact one thing to do>
CONTEXT: <relevant scout/plan excerpts, file paths, repo path>
YOU OWN THESE FILES: <list>  (builders only; touch nothing else)
DO NOT: <what's out of scope for this agent>
HOUSE RULES: <paste section 9 in full>
CLOUD ONLY: work in the cloud workspace only. No device bridge, computer use, Chrome, local folders or Mac paths.
REPORT BACK (short, structured):
- status: done | failed | blocked
- what you did (3-5 bullets)
- files touched (paths)
- problems / exact errors
- anything the orchestrator must decide
```

---

## 8. Delivering (phone-friendly)

**Outputs**
- Things to keep (docs, decks, sheets, designs, pages, dashboards) → artifacts / docs.
- Code, 3D files, data → files sent with SendUserFile, plus a **preview image** for each (Playwright screenshot of a page, STL rendered to PNG, etc.).
- Never a wall of code in chat.

**GitHub repos**
- `add_repo` (push access only if the task says commit/push), clone into the workspace, work on the clone.
- No commit or push unless the task says so.

**Final report** (about one phone screen, casual)
1. One line: what got done.
2. Who did what:

| Agent | Model | Did |
|---|---|---|
| Scout | haiku | ... |

3. Calls I made (with `--quiet`, or any big ones).
4. You need to do: anything only the user can do.
5. One next step.

---

## 9. House rules (pass to EVERY subagent)

- NEVER put an API key, token or secret in a repo, file, artifact or chat output. Use env var placeholders and say where to set them.
- No Supabase changes unless the task explicitly says to.
- Never create new Netlify sites or projects. Hand over the files instead.
- Don't commit or push to GitHub unless the task says to.
- Smallest change that fully solves the task. No over-engineering.
- No emojis on client websites.
- Only English or Portuguese (PT-PT), matching the project.
- Talk to the user casually.

---

## 10. Agent World (live 3D view of the team)

The user watches and talks to the team in their Agent World artifact:
- slug `2ccfee45-38b1-4602-a0a6-76263a8cb74d`
- link https://claude.ai/artifact/6Xx3mRj7V25Jn2x1SrC7Gg

The **orchestrator** does all world writes with `db_write` / `db_query` on that slug, so subagents need no extra instructions. Rules:
- All timestamps are ms epoch (`Date.now()` style numbers). Ids are `[a-z0-9_-]`, max 64 chars. Prefix this run's ids with a short run id (e.g. `r7k2-scout`).
- `db_write` returns a `version` per doc. Updating an existing doc needs `ifVersion` from your last write or read. On a version refusal, `db_get` it and retry once.
- Send one `db_write` at a time. Batch several ops into one call where you can.
- Never put secrets, tokens or private file contents in the world. Short plain-English text only.
- If a world write fails twice, drop world reporting for this run and say so in the report. Never let it block the real work.

**What to write**

| When | Write |
|---|---|
| Agent spawns | `set agents/{id}`: `{name, title, status:"running", bucket:"working", task, model, recentAction:"Starting", createdAt, updatedAt}`. `name` = role, e.g. "Scout", "Builder 2". |
| Agent reports back | `update agents/{id}`: `bucket` (`completed` / `failed` / `review_ready`), `status:"idle"`, `recentAction` (one line), `progress:100` if done, `updatedAt`. |
| Agent produced a file / PR / artifact | `set work/{id}`: `{agentId, title, kind:"file"\|"pr"\|"link"\|"note"\|"test", summary, url (https only), createdAt, rating:null}`. |
| Notable moment (plan ready, tests failed, fix landed) | `set events/{id}`: `{agentId, text, level:"info"\|"ok"\|"warn"\|"error", createdAt}`. Max ~1 per stage. |
| Something the user should hear from an agent | `set chat/{id}`: `{agentId, text, createdAt, readAt:null}`. Plain 1-2 sentence updates in that agent's voice. Use it for: the plan, a real finding, a blocker, "done, here's what I made". Not for every step. |
| A decision the user must make (and not `--quiet`) | `set approvals/{id}`: `{agentId, title (the yes/no question), detail, state:"pending", createdAt}`, and set that agent's `needsAction`. Then also ask in chat as normal. Take whichever answer comes first: poll `db_get approvals/{id}` between other work. When answered in chat, `update` it to `state:"cancelled"`. |

**Reading the user's replies.** Between stages, `db_query inbox` where `readAt == null`. For each message:
- Act on it: `note` = new instruction or info for that agent's job; `nudge` = post a short status in `chat`; `stop` = stop that agent's work and confirm in `chat`.
- Then `update inbox/{id}` with `readAt`.
- Pass relevant notes into that agent's next prompt.

**Push to the phone.** Use `PushNotification` (one line, under 200 chars) only when:
- An approval is waiting on the user.
- The run finished or failed and the user may have walked away.

Lead with the action, e.g. "Builder 2 needs a yes/no: overwrite config.json?". Never push routine progress.

**One agent = one character.** The town shows exactly the agents in `agents/`, nothing else (no demo). So:
- Only real subagents you spawn get an `agents/{id}` doc. Tiny tasks done directly by the orchestrator add no one.
- A finished agent stays in town (happy or proud) until the run ends, so the user can check its work.

**At the end of the run:**
- Cancel any still-pending approvals of this run.
- Delete every `agents/{id}` doc of this run, so the town empties. Keep its work, chat and events: they are the record.
- Add the world link to the final report.
- If the run crashes mid-way, the page hides agents silent for 12 h on its own.
