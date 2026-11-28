
# Caveman: reduce AI agent tokens with a voice and a proxy

> Caveman makes your AI agent say less and read less. Install the skill for shorter answers, or the CLI proxy to cut input tokens by 33.2%.

Caveman makes your AI agent say less and read less. Code stays exact. Brain still big. It is an open-source project with two rocks: a response skill that shortens what the agent says, and a local proxy that shrinks what the agent reads. Both run on your machine, with your keys, and need no hosted account to use locally.

## How caveman talks

Caveman is a voice, not broken grammar. Every reply follows the same structure:

| Rule | What it means |
| --- | --- |
| **Answer first** | `[thing] [action] [reason]. [next step].` No greeting, no "let me", no recap, no "hope this helps" |
| **One idea per sentence** | Built on ASD-STE100, the controlled English written for aircraft maintenance manuals: 20 words max, active voice, one term per thing |
| **Meaning never dropped** | Articles can go. `not`, `never`, `no`, `only` never go. Numbers and units stay exact |
| **Payload verbatim** | Code, commands, paths, error messages, and your existing code comments untouched, character for character. Small fix shows the changed lines, not the whole file again |
| **Quiet tool runs** | No chatter between tool calls. One line per phase, one line with the result |
| **Knows when to stop** | Security warnings, irreversible actions, step-by-step orders, questions back to you, and confused users get full sentences. Then grunt resumes |
| **Never performs** | No "me think", no caveman prefix. If caveman phrasing is not shorter, plain wins |
| **Your prompts stay yours** | Never rewritten. Research says that backfires |

Every reply runs a check before it sends: opener that announces the plan, deleted; closer that recaps, deleted; every negation, path, and number still there.

## The two rocks

### The skill (small rock)

Only want shorter answers? This is output compression alone. No proxy.

```bash
npx skills add JuliusBrussee/caveman -g
```

Works in Claude Code, Codex, Gemini CLI, Cursor, Windsurf, Cline, Copilot, and 30+ more. Type `/caveman` (`$caveman` in Codex) if it does not start on its own. Say `stop caveman` to go back.

Pick your club:

| Skill | Same answer | Tokens |
| --- | --- | --: |
| `/caveman` | New object ref each render, so React re-renders. Wrap the prop in `useMemo`. | 20 |
| `/ultracave` | Inline object prop, new ref, re-render. `useMemo`. | 14 |
| `/megacave` | 新參照致重繪。`useMemo`。 | **13** |

<sub>Token counts: tiktoken o200k.</sub>

### The proxy (big rock)

The skill shrinks what the agent **says**. The proxy shrinks what it **reads**: logs, test output, JSON, diffs, web pages. It runs on your machine, with your keys and your Claude Pro/Max login. Every original stays on your disk, and the agent can pull it back any time.

```bash
npm install -g @caveman-ai/cli && caveman setup --install
caveman claude        # or codex, gemini, aider, kilo, qwen, opencode, hermes, openclaw, pi
```

Your agent reads 33.2% fewer input tokens across whole sessions, same answers. It runs on your machine, with your keys and your Claude Pro/Max login. Needs Node.js 22.13+. After the first run, plain `claude` stays caveman'd.

## Key numbers

Outside labs first, then ours. Nothing rounded up.

| Who | Setup | Result |
| --- | --- | --- |
| **Adobe Research**, CAVEWOMAN paper (cites this repo) | Caveman-style output, eight models, five datasets | **Cost cut 1.4 to 2.4× per model, up to 3×** |
| **Elastic**, Elasticsearch Labs | Caveman mode remade for Elasticsearch, eight live MCP scenarios | **63.6% fewer response tokens.** "Zero information loss." |
| **JetBrains** | 86 real coding tasks, paired A/B | **No measurable quality loss** (p = 0.82). 8.5% fewer output tokens |

Two findings shaped caveman. Adobe found that cavemanning _your_ prompt makes answers longer and worse, so caveman never touches your prompt. JetBrains found that agent sessions are mostly code and tool calls, which the skill leaves alone. So caveman grew a second rock that shrinks what the agent _reads_: the proxy.

### Proxy benchmark: 33.2% fewer input tokens

| File type | The file, through caveman | File saved | Whole Claude Code session, 3 runs | Session saved |
| --- | --: | --: | --: | --: |
| CSV | 28,041 to **314** | **98.9%** | 165,823 to 74,484 | **55.1%** |
| Logs | 22,810 to **348** | **98.5%** | 148,807 to 74,068 | **50.2%** |
| YAML | 20,447 to **178** | **99.1%** | 132,124 to 71,027 | **46.2%** |
| Test output | 18,806 to **203** | **98.9%** | 150,377 to 108,514 | **27.8%** |
| JSON | 18,837 to **281** | **98.5%** | 147,975 to 108,939 | **26.4%** |
| HTML | 21,670 to 21,670 | none yet | 140,687 to 154,641 | 9.9% worse |
| **All six** | 130,611 to 22,994 | 82.4% | **885,793 to 591,673** | **33.2%** |

**18 of 18 answers right.** The file is each benchmark file run through today's compressor on its own. The session is the whole agent run, which also carries the system prompt, tool definitions, conversation, and caveman's own rules, so it moves less than the file. HTML has no compressor yet, so caveman paid its overhead and won nothing back. Each file hides one record in 61 to 72 KB of noise; your files will vary. Headroom on the same suite got 15 of 18 right and used 6.7% fewer tokens on those 15.

### Everything else

| What | Result |
| --- | --- |
| A web page the agent reads (`caveman browse`, 200-row table) | **121 tokens instead of 15,704** for a Playwright snapshot, 129.8× smaller. Tiny forms lose 2.3×. |
| Memory files like `CLAUDE.md` (`/caveman-compress`) | **4,138 tokens instead of 6,198** across five fixtures, 22.8% to 49.1% smaller per file, with every heading, code block, and path intact. |

The `/caveman` rules are about 1,160 tokens of text (tiktoken count). What that adds to your bill depends on caching; not measured yet. If you pay per request instead of per token (GitHub Copilot premium requests), a shorter answer costs the same, so skip it. Every case where caveman loses: see [Honest numbers](/caveman/benchmarks).

## What you get

| Command | What it does |
| --- | --- |
| `/caveman` · `/ultracave` · `/megacave` | The voice, the grunt, the 文言文. `/caveman status` shows the mode, `/caveman off` stops it |
| `/caveman-commit` | One-line Conventional Commit |
| `/caveman-review` | One finding per line: `L42: null deref. Guard it.` |
| `/caveman-compress <file>` | Shrinks memory files and backs up the original |
| `/caveman-stats` | Real token usage for this Claude Code session |
| `/caveman-help` | Every mode and command on one screen |
| `cavecrew` | Subagents that find, edit, and review code, then report back in caveman |
| `investigate-first` · `lean-build` · `surgical-patch` · `safe-refactor` · `migration` · `verify-and-stop` | Work patterns that write less code. Your agent picks them up when a task fits |
| `caveman-setup` · `caveman-discover` · `caveman-learn` · `caveman-manage` · `caveman-optimize` · `caveman-explore` · `caveman-evidence-review` | Drive the proxy from inside your agent |

## Privacy

The skill runs on your machine and sends nothing. The `caveman` CLI sends usage stats by default: commands run, token counts, a random install ID, OS, and IP. Never your prompts, code, or file paths. One person maintains this for free, and those stats show what to build next. Turn it off for good with `caveman telemetry off` or `DO_NOT_TRACK=1`. The full list, and how to delete what was sent: [SECURITY.md](https://github.com/JuliusBrussee/caveman/blob/main/SECURITY.md).

## Next steps

- [Quickstart](/caveman/quickstart): Install Caveman and run your first compressed session in under two minutes.
- [Skills](/caveman/skills): Learn how the response skill works and how to use `/caveman`, `/ultracave`, and `/megacave`.
- [Engine](/caveman/engine): Understand how the Engine detects payload shapes and applies transforms.
- [CLI Reference](/caveman/cli-reference): Browse every `caveman` command, flag, and environment variable.
- [Middleware](/caveman/middleware): Add compression to your own agent or app with TypeScript or Python middleware.
- [Caveman Cloud](/index): Looking for the hosted product? Go to the Caveman Cloud docs.
