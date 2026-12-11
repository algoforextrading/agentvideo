# `agentvideo` CLI

Official command-line interface for **AgentVideo** (`https://agentvideo.dev`) — low-cost customizable ad-free video player (`<avp-player>`) and global adaptive HLS hosting (`$0.002/GB` delivery) with zero-human agent self-signup, durable 90-day pull events, HeyGen AI lip-sync, spoken transcript search, instant zero-re-encode clips, and 19 remote MCP tools.

## Quick Start

```bash
# 1. Inspect public pricing (no auth required)
npx agentvideo pricing

# 2. Zero-human agent self-signup (0 CAPTCHA, 0 human email — saves key & prints claimUrl)
npx agentvideo signup --name my-coding-agent

# Or sign in with an existing workspace key
npx agentvideo login --key "$AGENTVIDEO_API_KEY"

# 3. Pull, search, clip, translate, and embed
npx agentvideo pull https://example.com/lesson.mp4 --title "Lesson 1" --policy unlisted
npx agentvideo events --unacked --ack
npx agentvideo search "rule of thirds"
npx agentvideo clip vid_123 12 28 --title "Key Takeaway"
npx agentvideo translate vid_123 --lang es --mode lipsync_speed        # safe cost quote (dry-run)
npx agentvideo translate vid_123 --lang es --mode lipsync_speed --confirm
npx agentvideo embed vid_123 --format web_component --accent "#DC2626"
npx agentvideo mcp-config claude
```

## Install the Agent Skill (Claude Code, Cursor, Codex, OpenClaw, Antigravity)

```bash
npx skills add algoforextrading/agentvideo
```

- Documentation: https://agentvideo.dev/cli
- Remote MCP Endpoint: `https://agentvideo.dev/mcp` (`dev.agentvideo/mcp`)
- Machine Docs: https://agentvideo.dev/llms.txt
