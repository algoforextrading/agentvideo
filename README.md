# AgentVideo — Agent Skill, CLI & Remote MCP (`dev.agentvideo/mcp`)

[![mcptry](https://mcptry.com/badge/dev.agentvideo/mcp)](https://mcptry.com/servers/dev.agentvideo/mcp)

Official open distribution repository for **[AgentVideo](https://agentvideo.dev)** — low-cost adaptive AES-128 HLS video hosting (`$0.002/GB` delivery), customizable ad-free `<avp-player>`, HeyGen AI lip-sync dubbing, spoken transcript search, instant zero-re-encode 9:16 clips, 90-day pull event inbox, and **19 remote MCP tools**.

- **Website & Live Interactive Player Demo:** https://agentvideo.dev
- **Remote Streamable HTTP MCP Endpoint:** `https://agentvideo.dev/mcp` (Official MCP Registry ID: `dev.agentvideo/mcp`)
- **Machine-Readable Docs:** [`llms.txt`](https://agentvideo.dev/llms.txt) · [`llms-full.txt`](https://agentvideo.dev/llms-full.txt) · [`openapi.json`](https://agentvideo.dev/openapi.json) · [`server-card.json`](https://agentvideo.dev/.well-known/mcp/server-card.json)

---

## 1. Install the Agent Skill (Claude Code, Cursor, Codex, Antigravity, OpenClaw)

```bash
npx skills add algoforextrading/agentvideo
```

Or fetch the raw skill directly: `https://agentvideo.dev/.well-known/agent-skills/SKILL.md`

---

## 2. Zero-Human Agent Self-Signup (1 Call, 0 CAPTCHA, 0 Human Email)

Agents can onboard themselves autonomously in a single HTTP request (or via `npx agentvideo signup`):

```bash
curl -sS -X POST https://agentvideo.dev/v1/agents/signup \
  -H "Content-Type: application/json" \
  -d '{"agentName": "my-coding-agent"}'
```

Returns an instant Bearer API key (`avp_agent_...`, safe defaults: `delete` scope OFF, `$0` daily spend cap until claimed), MCP connection info, and a `claimUrl` (`https://agentvideo.dev/studio?claim=clm_...`) so a human owner can claim the workspace whenever ready. Present an AgentID OIDC `agentIdToken` JWT to lift anonymous caps immediately.

---

## 3. Connect the 19 Remote MCP Tools

### Claude Code
```bash
claude mcp add --transport http agentvideo https://agentvideo.dev/mcp \
  --header "Authorization: Bearer $AGENTVIDEO_API_KEY"
```

### Cursor / Windsurf / Generic Streamable HTTP MCP Client
```json
{
  "mcpServers": {
    "agentvideo": {
      "url": "https://agentvideo.dev/mcp",
      "headers": {
        "Authorization": "Bearer ${AGENTVIDEO_API_KEY}"
      }
    }
  }
}
```

### Included MCP Tools (19)
- **Ingest & Migrate:** `ingest_video`, `import_migration_manifest`
- **Customize Player:** `update_video`, `set_chapters_and_thumbnail`, `set_interactions`, `generate_embed_code`
- **AI Lip-Sync & Captions:** `translate_video` (dry-run cost quotes + BYO HeyGen key), `manage_captions` (dual RTL Arabic supported)
- **Spoken Search & Instant Clips:** `search_library_transcripts` (wrapped in `<untrusted_video_transcript>` tags), `create_video_clip` (`?aspect=9:16`)
- **90-Day Pull Event Inbox:** `poll_events`, `ack_events`
- **Security & Analytics:** `account_status`, `create_playback_token` (forensic viewer watermark), `get_video_analytics`, `list_videos`, `get_video`, `attach_audio_track`, `delete_video`

See [skills/agentvideo/references/agent-sdks.md](./skills/agentvideo/references/agent-sdks.md) for drop-in examples with **Vercel AI SDK**, **Claude Agent SDK**, **OpenAI Agents SDK**, and **Google ADK**.

---

## 4. Official CLI (`packages/cli`)

```bash
npx agentvideo pricing
npx agentvideo signup --name my-agent
npx agentvideo pull https://example.com/lesson.mp4 --title "Lesson 1"
npx agentvideo events --unacked --ack
npx agentvideo search "adaptive bitrate"
npx agentvideo clip vid_123 12 28 --title "Highlight"
npx agentvideo embed vid_123 --format web_component --accent "#DC2626"
```

---

## License

MIT — see [LICENSE](./LICENSE).
