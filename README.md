# AgentVideo — AI Video Editing, Auto-Clipping & Adaptive Hosting Skill + MCP (`dev.agentvideo/mcp`)

[![mcptry](https://mcptry.com/badge/dev.agentvideo/mcp)](https://mcptry.com/servers/dev.agentvideo/mcp)

Official open skill, CLI, and **21-tool remote MCP server** for **[AgentVideo](https://agentvideo.dev)** — letting **Claude Code (Claude Opus 5.5), Cursor, Codex, Antigravity, and OpenClaw** edit videos in the cloud (trim, cut spoken mistakes/pauses by transcript, broadcast audio loudness normalization, `9:16` / `1:1` crop), auto-generate viral vertical clips, compress up to 77% smaller with **AVP HyperPack™**, add HeyGen AI lip-sync dubs, and publish/embed finished videos rendered by **HyperFrames**, **Remotion**, or **Ghost Editor**.

- **Website & Live Interactive Player Demo:** https://agentvideo.dev
- **Remote Streamable HTTP MCP Endpoint:** `https://agentvideo.dev/mcp` (Official MCP Registry ID: `dev.agentvideo/mcp` · **100/100** mcptry score & **A 100/100** security grade)
- **Machine-Readable Docs:** [`llms.txt`](https://agentvideo.dev/llms.txt) · [`llms-full.txt`](https://agentvideo.dev/llms-full.txt) · [`openapi.json`](https://agentvideo.dev/openapi.json) · [`server-card.json`](https://agentvideo.dev/.well-known/mcp/server-card.json)

---

## Concrete Outcome (Real Production Benchmark)

| Pipeline (1080p30 English + Spanish Lesson, 103.8s + 101.9s) | Stored Footprint | Space Saved | Output |
| :--- | ---: | ---: | :--- |
| Raw Uploaded MP4s | 410.3 MB | Baseline | Slow single-file download |
| Standard Multi-Quality Video Host | ~205.0 MB | -50% | Duplicates audio 4× and identical scenes per language |
| **AgentVideo HyperPack™ + Cross-Variant Dedup** | **95.2 MB** | **-77% smaller** | AES-128 adaptive HLS (`1080p→360p`), instant 9:16 clips, playable everywhere |

---

## 1. One-Command Skill Install (Claude Code, Cursor, Codex, OpenClaw)

```bash
npx skills add algoforextrading/agentvideo
```

Or fetch the raw skill directly: `https://agentvideo.dev/.well-known/agent-skills/SKILL.md`

---

## 2. Zero-Human Agent Self-Signup (1 Call, 0 CAPTCHA, 0 Human Email)

```bash
curl -sS -X POST https://agentvideo.dev/v1/agents/signup \
  -H "Content-Type: application/json" \
  -d '{"agentName": "my-coding-agent"}'
```

Returns an instant Bearer API key (`avp_agent_...`, safe defaults: `delete` scope OFF, `$0` daily spend cap until claimed), MCP connection info, and a `claimUrl` (`https://agentvideo.dev/studio?claim=clm_...`) so a human owner can claim the workspace whenever ready.

---

## 3. Connect the 21 Remote MCP Tools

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

### Included MCP Tools (21)
- **Cloud Video Editing & Auto-Shorts:** `edit_video` (trim start/end, remove transcript mistake ranges, EBU R128 `-16 LUFS` broadcast loudness normalization, `9:16` vertical / `1:1` square crop), `suggest_video_clips` (transcript + chapter highlight detection with `autoCreate: true` for instant `9:16` Shorts/Reels), `create_video_clip`
- **Ingest, Compress & Migrate:** `ingest_video` (supports inline `editOptions` + AVP HyperPack™ compression + cross-variant dedup), `import_migration_manifest`
- **Customize Player:** `update_video`, `set_chapters_and_thumbnail`, `set_interactions`, `generate_embed_code`
- **AI Lip-Sync & Captions:** `translate_video` (dry-run cost quotes + BYO HeyGen key), `manage_captions` (dual RTL Arabic supported)
- **Spoken Search:** `search_library_transcripts` (wrapped in `<untrusted_video_transcript>` tags)
- **90-Day Pull Event Inbox:** `poll_events`, `ack_events`
- **Security & Analytics:** `account_status`, `create_playback_token` (forensic viewer watermark), `get_video_analytics`, `list_videos`, `get_video`, `attach_audio_track`, `delete_video`

### Workflows & SDK Guides
- **Pair with HyperFrames (`heygen-com/hyperframes`), Remotion & Ghost Editor:** [skills/agentvideo/references/ai-video-editors.md](./skills/agentvideo/references/ai-video-editors.md)
- **Vercel AI SDK, Claude Agent SDK, OpenAI Agents SDK & Google ADK:** [skills/agentvideo/references/agent-sdks.md](./skills/agentvideo/references/agent-sdks.md)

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
