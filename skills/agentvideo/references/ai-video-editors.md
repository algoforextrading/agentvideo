# Publishing from AI Video Editors (HyperFrames, Remotion, Ghost Editor & Claude Code)

Local AI video editors and coding-agent skills render finished `.mp4` files onto a laptop or sandbox — leaving you without adaptive streaming, compression, privacy locks, multilingual dubbing, analytics, or embeddable players.

**AgentVideo** is the publishing, editing, and global delivery layer for every AI video editor (`$0.002/GB` delivery, up to 77% smaller files via **AVP HyperPack™**, and **21 remote MCP tools**).

---

## 1. HeyGen HyperFrames (`heygen-com/hyperframes`) → AgentVideo

Render a deterministic HTML/CSS/GSAP video locally with HyperFrames, then publish, normalize audio, compress, clip, and embed via AgentVideo MCP:

```bash
# 1. Install both skills in Claude Code / Cursor / Codex
npx skills add heygen-com/hyperframes
npx skills add algoforextrading/agentvideo

# 2. One-shot zero-human AgentVideo onboarding (if AGENTVIDEO_API_KEY is unset)
curl -sS -X POST https://agentvideo.dev/v1/agents/signup \
  -H "Content-Type: application/json" \
  -d '{"agentName": "hyperframes-publisher"}'
```

**Prompt for Claude Code (Claude Opus 5.5) / Cursor / Codex:**
> "Create a 30-second product launch video with HyperFrames, render it to `./out/launch.mp4`, then publish it to AgentVideo with broadcast audio loudness normalization (`normalizeAudio: true`), generate English + Spanish captions, auto-suggest 3 vertical `9:16` Shorts clips (`suggest_video_clips` with `autoCreate: true`), and return the responsive `<avp-player>` embed code."

---

## 2. Remotion / Motion Skills / Ghost Editor → AgentVideo

After rendering any local `.mp4` with Remotion (`remotion-dev/skills`), `claude-motion`, or `Ghost Editor`:

1. Call MCP tool `ingest_video` (or `POST /v1/videos/uploads`) to get a direct cloud upload URL — OR pass a public/signed `url` with `editOptions` (`trimStartSec`, `trimEndSec`, `removeRanges`, `normalizeAudio: true`, `aspectCrop: "9:16"`).
2. Call `edit_video` anytime later to cut out spoken mistakes/pauses (`removeRanges: [{ startSec: 12.4, endSec: 16.8 }]`), normalize audio (`-16 LUFS`), or export a `9:16` vertical cut without opening Premiere.
3. Call `suggest_video_clips` (`autoCreate: true`, `aspectRatio: "9:16"`) to automatically turn a long tutorial or webinar into instant zero-re-encode shareable Reels/Shorts links.
4. Call `translate_video` to add HeyGen AI lip-sync dubs — **AVP HyperPack™** automatically reuses identical B-roll/slide scenes across languages so adding Spanish, German, or Arabic doesn't double your storage bill.

---

## 3. Transcript-Driven Editing Workflow (Zero Local FFmpeg Needed)

```json
// Step 1: Search the spoken transcript for a mistake or filler section
{
  "tool": "search_library_transcripts",
  "arguments": { "query": "um wait let me redo that", "videoId": "vid_123" }
}

// Step 2: Cut that exact timestamp range + normalize microphone audio in the cloud
{
  "tool": "edit_video",
  "arguments": {
    "videoId": "vid_123",
    "removeRanges": [{ "startSec": 41.2, "endSec": 48.6 }],
    "normalizeAudio": true,
    "createNewVideo": true
  }
}

// Step 3: Auto-find and create vertical 9:16 social highlight clips
{
  "tool": "suggest_video_clips",
  "arguments": {
    "videoId": "vid_123",
    "maxClips": 3,
    "autoCreate": true,
    "aspectRatio": "9:16"
  }
}
```
