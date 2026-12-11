# AgentVideo Agent SDK Integrations

Connect any AI agent framework directly to AgentVideo's 19 remote Streamable HTTP MCP tools (`https://agentvideo.dev/mcp`) — or let your agent self-onboard with zero human steps via `POST https://agentvideo.dev/v1/agents/signup`.

---

## 1. Zero-Human Bootstrap (Any Runtime)

```ts
const signup = await fetch('https://agentvideo.dev/v1/agents/signup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ agentName: 'video-pipeline-agent' }),
}).then((r) => r.json());

const apiKey = signup.apiKey.rawKey; // avp_agent_...
console.log('Share with human owner to claim:', signup.claimUrl);
```

---

## 2. Vercel AI SDK (`@ai-sdk/mcp`)

```ts
import { experimental_createMCPClient as createMCPClient, generateText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';

const mcp = await createMCPClient({
  transport: {
    type: 'http',
    url: 'https://agentvideo.dev/mcp',
    headers: { Authorization: `Bearer ${process.env.AGENTVIDEO_API_KEY}` },
  },
});

const tools = await mcp.tools();
const { text } = await generateText({
  model: anthropic('claude-sonnet-4-5'),
  tools,
  prompt: 'Poll my AgentVideo event inbox, list ready videos, and generate a React embed snippet with accent #DC2626.',
});
console.log(text);
await mcp.close();
```

---

## 3. Claude Agent SDK

```ts
import { query } from '@anthropic-ai/claude-agent-sdk';

for await (const msg of query({
  prompt: 'Pull https://cdn.example.com/demo.mp4 into AgentVideo with Idempotency-Key demo-v1 and return the embed code.',
  options: {
    mcpServers: {
      agentvideo: {
        type: 'http',
        url: 'https://agentvideo.dev/mcp',
        headers: { Authorization: `Bearer ${process.env.AGENTVIDEO_API_KEY}` },
      },
    },
  },
})) {
  console.log(msg);
}
```

---

## 4. OpenAI Agents SDK

```ts
import { Agent, MCPServerStreamableHttp, run } from '@openai/agents';

const avpMcp = new MCPServerStreamableHttp({
  url: 'https://agentvideo.dev/mcp',
  name: 'agentvideo',
  requestInit: {
    headers: { Authorization: `Bearer ${process.env.AGENTVIDEO_API_KEY}` },
  },
});
await avpMcp.connect();

const agent = new Agent({
  name: 'Video Ops Agent',
  instructions: 'Manage adaptive HLS video hosting via AgentVideo MCP. Always dry-run HeyGen translations first.',
  mcpServers: [avpMcp],
});

const result = await run(agent, 'Check my account_status and poll_events for any completed transcodes.');
console.log(result.finalOutput);
await avpMcp.close();
```

---

## 5. Google ADK (Python)

```python
import os
from google.adk.agents import LlmAgent
from google.adk.tools.mcp_tool.mcp_toolset import MCPToolset, StreamableHTTPConnectionParams

video_agent = LlmAgent(
    model="gemini-3-flash-preview",
    name="agentvideo_ops",
    instruction="Host, customize, search, and clip video using AgentVideo MCP tools.",
    tools=[
        MCPToolset(
            connection_params=StreamableHTTPConnectionParams(
                url="https://agentvideo.dev/mcp",
                headers={"Authorization": f"Bearer {os.environ['AGENTVIDEO_API_KEY']}"},
            )
        )
    ],
)
```
