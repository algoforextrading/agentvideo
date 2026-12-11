import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

export interface CliConfig {
  apiKey?: string;
  baseUrl?: string;
}

export interface CliIo {
  stdout: (line: string) => void;
  stderr: (line: string) => void;
  fetchImpl?: typeof fetch;
  env?: NodeJS.ProcessEnv;
  configPath?: string;
}

const DEFAULT_BASE_URL = 'https://agentvideo.dev';
const CHUNK_SIZE_BYTES = 10 * 1024 * 1024;

export function defaultConfigPath(): string {
  return join(homedir(), '.config', 'agentvideo', 'config.json');
}

export function loadCliConfig(configPath = defaultConfigPath()): CliConfig {
  try {
    if (!existsSync(configPath)) return {};
    return JSON.parse(readFileSync(configPath, 'utf8')) as CliConfig;
  } catch {
    return {};
  }
}

export function saveCliConfig(cfg: CliConfig, configPath = defaultConfigPath()): void {
  const dir = join(configPath, '..');
  mkdirSync(dir, { recursive: true });
  writeFileSync(configPath, JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
  try {
    chmodSync(configPath, 0o600);
  } catch {
    // Ignore on filesystems without POSIX chmod
  }
}

export interface ParsedArgs {
  positional: string[];
  flags: Record<string, string | boolean>;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]!;
    if (tok.startsWith('--')) {
      const eq = tok.indexOf('=');
      if (eq !== -1) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      } else {
        const key = tok.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (tok === '-h') {
      flags['help'] = true;
    } else if (tok === '-v') {
      flags['version'] = true;
    } else {
      positional.push(tok);
    }
  }
  return { positional, flags };
}

function getHelpText(): string {
  return `agentvideo v1.0.0 — Video Hosting & Customizable Player CLI (https://agentvideo.dev)

Usage:
  agentvideo <command> [options]

Commands:
  signup [--name <agentName>] [--agentid-token <jwt>] [--json]  Zero-human agent signup + save key & claimUrl
  login --key <API_KEY> [--base-url <url>]         Save API key to ~/.config/agentvideo/config.json
  events [--after <seq>] [--unacked] [--ack] [--json]  Poll durable 90-day pull event inbox
  pricing [--json]                                 Show plans & overage rates (no auth required)
  status [--json]                                  Show workspace plan, quotas & credit wallet
  list [--folder <f>] [--status <s>] [--json]      List videos in your workspace
  pull <url> [--title <t>] [--policy <p>] [--json] Pull & encode a video server-to-server
  upload <file> [--title <t>] [--policy <p>]       Upload local video (direct or chunked multi-GB)
  player <videoId> [--accent <#hex>] [--policy <p>]Customize player accent, privacy & allowed domains
  search <query> [--lang <en>] [--json]            Search spoken dialogue across entire video library
  clip <videoId> <startSec> <endSec> [--title <t>] Create instant zero-re-encode /clip/:slug link
  translate <videoId> --lang es,de [--confirm]     Estimate (default dry-run) or launch HeyGen lip-sync
  embed <videoId> [--format web_component|iframe|react]  Print copy-ready player embed code
  mcp-config [claude|cursor|codex]                 Print remote Streamable HTTP MCP config

Environment:
  AGENTVIDEO_API_KEY       Bearer API key (avp_live_...)
  AGENTVIDEO_BASE_URL      Override API base URL (default: https://agentvideo.dev)
`;
}

async function apiJson<T = unknown>(
  baseUrl: string,
  path: string,
  opts: { method?: string; apiKey?: string; body?: unknown; fetchImpl: typeof fetch },
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.apiKey) headers['Authorization'] = `Bearer ${opts.apiKey}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await opts.fetchImpl(`${baseUrl.replace(/\/$/, '')}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    // plain text fallback
  }
  if (!res.ok) {
    const msg =
      typeof parsed === 'object' && parsed !== null && 'message' in parsed
        ? String((parsed as { message: unknown }).message)
        : `HTTP ${res.status}: ${text.slice(0, 200)}`;
    throw new Error(msg);
  }
  return parsed as T;
}

export async function runCli(argv: string[], io: CliIo): Promise<number> {
  const fetchImpl = io.fetchImpl ?? fetch;
  const env = io.env ?? process.env;
  const configPath = io.configPath ?? defaultConfigPath();
  const { positional, flags } = parseArgs(argv);
  const cmd = positional[0];
  const asJson = Boolean(flags['json']);

  if (flags['version'] || cmd === 'version') {
    io.stdout('agentvideo 1.0.0');
    return 0;
  }
  if (!cmd || flags['help'] || cmd === 'help') {
    io.stdout(getHelpText());
    return 0;
  }

  const saved = loadCliConfig(configPath);
  const baseUrl = String(flags['base-url'] || env['AGENTVIDEO_BASE_URL'] || saved.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
  const apiKey = String(flags['key'] || env['AGENTVIDEO_API_KEY'] || saved.apiKey || '');

  const requireKey = (): string => {
    if (!apiKey) {
      throw new Error('Missing API key. Run `agentvideo login --key avp_live_...` or export AGENTVIDEO_API_KEY.');
    }
    return apiKey;
  };

  try {
    if (cmd === 'signup') {
      const payload: Record<string, unknown> = {};
      if (typeof flags['name'] === 'string') payload['agentName'] = flags['name'];
      if (typeof flags['agentid-token'] === 'string') payload['agentIdToken'] = flags['agentid-token'];
      const data = await apiJson<{
        tenant: { id: string; name: string };
        apiKey: { rawKey: string; prefix: string };
        claimUrl: string;
        mcp: { url: string };
      }>(baseUrl, '/v1/agents/signup', { method: 'POST', body: payload, fetchImpl });
      if (!flags['no-save']) {
        saveCliConfig({ apiKey: data.apiKey.rawKey, baseUrl }, configPath);
      }
      if (asJson) {
        io.stdout(JSON.stringify(data, null, 2));
      } else {
        io.stdout(`Workspace: ${data.tenant.name} (${data.tenant.id})`);
        io.stdout(`API Key:   ${data.apiKey.rawKey} (saved to ${configPath})`);
        io.stdout(`MCP URL:   ${data.mcp.url}`);
        io.stdout(`Claim URL: ${data.claimUrl}`);
      }
      return 0;
    }

    if (cmd === 'events') {
      const key = requireKey();
      const qs = new URLSearchParams();
      if (typeof flags['after'] === 'string') qs.set('after', flags['after']);
      if (flags['unacked']) qs.set('unackedOnly', 'true');
      if (typeof flags['types'] === 'string') qs.set('types', flags['types']);
      if (typeof flags['limit'] === 'string') qs.set('limit', flags['limit']);
      const data = await apiJson<{
        events: Array<{ seq: number; id: string; event: string; resourceId: string | null; createdAt: number }>;
        nextCursor: number;
        hasMore: boolean;
      }>(baseUrl, `/v1/events${qs.toString() ? `?${qs.toString()}` : ''}`, { apiKey: key, fetchImpl });
      if (flags['ack'] && data.events.length > 0) {
        await apiJson(baseUrl, '/v1/events/ack', {
          method: 'POST',
          apiKey: key,
          body: { upToSeq: data.nextCursor },
          fetchImpl,
        });
      }
      if (asJson) {
        io.stdout(JSON.stringify(data, null, 2));
      } else if (data.events.length === 0) {
        io.stdout(`No new events (cursor: ${data.nextCursor}).`);
      } else {
        for (const ev of data.events) {
          io.stdout(`#${ev.seq}  ${ev.event}  ${ev.resourceId ?? '-'}  (${ev.id})`);
        }
        io.stdout(`Next cursor: ${data.nextCursor}${flags['ack'] ? ' (acknowledged)' : ''}`);
      }
      return 0;
    }

    if (cmd === 'login') {
      const key = typeof flags['key'] === 'string' ? flags['key'].trim() : positional[1]?.trim();
      if (!key) throw new Error('Usage: agentvideo login --key <AGENTVIDEO_API_KEY>');
      saveCliConfig({ apiKey: key, baseUrl }, configPath);
      io.stdout(asJson ? JSON.stringify({ ok: true, baseUrl, configPath }) : `Saved credentials for ${baseUrl} -> ${configPath}`);
      return 0;
    }

    if (cmd === 'pricing') {
      const data = await apiJson<Record<string, unknown>>(baseUrl, '/v1/pricing', { fetchImpl });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    if (cmd === 'mcp-config') {
      const client = (positional[1] ?? 'claude').toLowerCase();
      if (client === 'cursor') {
        io.stdout(
          JSON.stringify(
            {
              mcpServers: {
                agentvideo: {
                  url: `${baseUrl}/mcp`,
                  headers: { Authorization: 'Bearer ${env:AGENTVIDEO_API_KEY}' },
                },
              },
            },
            null,
            2,
          ),
        );
      } else if (client === 'codex') {
        io.stdout(`[mcp_servers.agentvideo]\nurl = "${baseUrl}/mcp"\nbearer_token_env_var = "AGENTVIDEO_API_KEY"`);
      } else {
        io.stdout(
          `claude mcp add --transport http agentvideo ${baseUrl}/mcp \\\n  --header "Authorization: Bearer $AGENTVIDEO_API_KEY"`,
        );
      }
      return 0;
    }

    if (cmd === 'embed') {
      const videoId = positional[1];
      if (!videoId) throw new Error('Usage: agentvideo embed <videoId> [--format web_component|iframe|react] [--accent #0066FF]');
      const format = String(flags['format'] || 'web_component');
      const accent = String(flags['accent'] || '#0066FF');
      const share = typeof flags['share'] === 'string' ? `?share=${encodeURIComponent(flags['share'])}` : '';
      if (format === 'iframe') {
        io.stdout(
          `<div style="position:relative;padding-top:56.25%;"><iframe src="${baseUrl}/embed/${videoId}${share}" style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:12px;" allow="fullscreen; picture-in-picture" loading="lazy"></iframe></div>`,
        );
      } else if (format === 'react') {
        io.stdout(
          `import { AvpPlayer } from '@avp/player';\n\nexport function Video() {\n  return <AvpPlayer configUrl="${baseUrl}/v/${videoId}/config${share}" accentColor="${accent}" />;\n}`,
        );
      } else {
        io.stdout(
          `<script src="${baseUrl}/static/avp-player.iife.js" defer></script>\n<avp-player config-url="${baseUrl}/v/${videoId}/config${share}" accent-color="${accent}"></avp-player>`,
        );
      }
      return 0;
    }

    if (cmd === 'status') {
      const data = await apiJson(baseUrl, '/v1/account/status', { apiKey: requireKey(), fetchImpl });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    if (cmd === 'list') {
      const qs = new URLSearchParams();
      if (typeof flags['folder'] === 'string') qs.set('folder', flags['folder']);
      if (typeof flags['status'] === 'string') qs.set('status', flags['status']);
      if (typeof flags['limit'] === 'string') qs.set('limit', flags['limit']);
      const data = await apiJson<{ videos?: Array<{ id: string; title: string; status: string; duration_s: number }> }>(
        baseUrl,
        `/v1/videos${qs.toString() ? `?${qs.toString()}` : ''}`,
        { apiKey: requireKey(), fetchImpl },
      );
      if (asJson) {
        io.stdout(JSON.stringify(data, null, 2));
      } else {
        const list = data.videos ?? [];
        if (list.length === 0) io.stdout('No videos found.');
        for (const v of list) io.stdout(`${v.id}  [${v.status}]  ${Math.round(v.duration_s ?? 0)}s  ${v.title}`);
      }
      return 0;
    }

    if (cmd === 'pull') {
      const url = positional[1];
      if (!url) throw new Error('Usage: agentvideo pull <https-url> [--title <title>] [--folder <folder>] [--policy unlisted]');
      const data = await apiJson(baseUrl, '/v1/videos/pull', {
        method: 'POST',
        apiKey: requireKey(),
        body: {
          url,
          title: typeof flags['title'] === 'string' ? flags['title'] : basename(url.split('?')[0] || 'Video'),
          folder: typeof flags['folder'] === 'string' ? flags['folder'] : undefined,
          playbackPolicy: typeof flags['policy'] === 'string' ? flags['policy'] : 'unlisted',
          keepOriginal: Boolean(flags['keep-original']),
        },
        fetchImpl,
      });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    if (cmd === 'upload') {
      const filePath = positional[1];
      if (!filePath || !existsSync(filePath)) throw new Error('Usage: agentvideo upload <local-video-file> [--title <title>]');
      const key = requireKey();
      const fileBytes = readFileSync(filePath);
      const size = statSync(filePath).size;
      const title = typeof flags['title'] === 'string' ? flags['title'] : basename(filePath);
      const created = await apiJson<{ video: { id: string } }>(baseUrl, '/v1/videos/uploads', {
        method: 'POST',
        apiKey: key,
        body: {
          title,
          folder: typeof flags['folder'] === 'string' ? flags['folder'] : undefined,
          playbackPolicy: typeof flags['policy'] === 'string' ? flags['policy'] : 'unlisted',
          keepOriginal: Boolean(flags['keep-original']),
        },
        fetchImpl,
      });
      const videoId = created.video.id;

      if (size <= CHUNK_SIZE_BYTES) {
        const putRes = await fetchImpl(`${baseUrl}/v1/videos/${videoId}/upload-binary`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'video/mp4' },
          body: fileBytes,
        });
        if (!putRes.ok) throw new Error(`Upload failed: HTTP ${putRes.status}`);
        io.stdout(JSON.stringify({ ok: true, videoId, bytes: size, mode: 'direct' }, null, 2));
      } else {
        const started = await apiJson<{ uploadId: string; r2Key: string }>(
          baseUrl,
          `/v1/videos/${videoId}/multipart/start`,
          { method: 'POST', apiKey: key, fetchImpl },
        );
        const parts: Array<{ partNumber: number; etag: string }> = [];
        let partNumber = 1;
        for (let offset = 0; offset < size; offset += CHUNK_SIZE_BYTES) {
          const chunk = fileBytes.subarray(offset, Math.min(size, offset + CHUNK_SIZE_BYTES));
          const partRes = await fetchImpl(
            `${baseUrl}/v1/videos/${videoId}/multipart/${encodeURIComponent(started.uploadId)}/part/${partNumber}?r2Key=${encodeURIComponent(started.r2Key)}`,
            {
              method: 'PUT',
              headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/octet-stream' },
              body: chunk,
            },
          );
          if (!partRes.ok) throw new Error(`Part ${partNumber} failed: HTTP ${partRes.status}`);
          const pData = (await partRes.json()) as { partNumber: number; etag: string };
          parts.push({ partNumber: pData.partNumber, etag: pData.etag });
          partNumber++;
        }
        await apiJson(baseUrl, `/v1/videos/${videoId}/multipart/${encodeURIComponent(started.uploadId)}/complete`, {
          method: 'POST',
          apiKey: key,
          body: { r2Key: started.r2Key, parts, totalBytes: size },
          fetchImpl,
        });
        io.stdout(JSON.stringify({ ok: true, videoId, bytes: size, parts: parts.length, mode: 'multipart' }, null, 2));
      }
      return 0;
    }

    if (cmd === 'player') {
      const videoId = positional[1];
      if (!videoId) throw new Error('Usage: agentvideo player <videoId> [--accent #0066FF] [--policy unlisted] [--domains a.com,b.com]');
      const body: Record<string, unknown> = {};
      if (typeof flags['accent'] === 'string') body['playerTheme'] = { accentColor: flags['accent'] };
      if (typeof flags['policy'] === 'string') body['playbackPolicy'] = flags['policy'];
      if (typeof flags['domains'] === 'string') {
        body['allowedDomains'] = flags['domains'].split(',').map((d) => d.trim()).filter(Boolean);
      }
      const data = await apiJson(baseUrl, `/v1/videos/${videoId}`, {
        method: 'PATCH',
        apiKey: requireKey(),
        body,
        fetchImpl,
      });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    if (cmd === 'search') {
      const query = positional.slice(1).join(' ').trim();
      if (!query) throw new Error('Usage: agentvideo search <spoken phrase> [--lang en]');
      const qs = new URLSearchParams({ q: query });
      if (typeof flags['lang'] === 'string') qs.set('lang', flags['lang']);
      const data = await apiJson(baseUrl, `/v1/videos/search?${qs.toString()}`, { apiKey: requireKey(), fetchImpl });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    if (cmd === 'clip') {
      const [, videoId, startRaw, endRaw] = positional;
      if (!videoId || startRaw === undefined || endRaw === undefined) {
        throw new Error('Usage: agentvideo clip <videoId> <startSec> <endSec> [--title "Highlight"]');
      }
      const data = await apiJson(baseUrl, `/v1/videos/${videoId}/clips`, {
        method: 'POST',
        apiKey: requireKey(),
        body: {
          title: typeof flags['title'] === 'string' ? flags['title'] : `Clip ${startRaw}s-${endRaw}s`,
          startSec: Number(startRaw),
          endSec: Number(endRaw),
        },
        fetchImpl,
      });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    if (cmd === 'translate') {
      const videoId = positional[1];
      const langsRaw = typeof flags['lang'] === 'string' ? flags['lang'] : '';
      const targetLanguages = langsRaw.split(',').map((l) => l.trim()).filter(Boolean);
      if (!videoId || targetLanguages.length === 0) {
        throw new Error('Usage: agentvideo translate <videoId> --lang es,de [--mode lipsync_speed] [--confirm]');
      }
      const data = await apiJson(baseUrl, `/v1/videos/${videoId}/translate`, {
        method: 'POST',
        apiKey: requireKey(),
        body: {
          targetLanguages,
          mode: typeof flags['mode'] === 'string' ? flags['mode'] : 'lipsync_speed',
          dryRun: !Boolean(flags['confirm']),
        },
        fetchImpl,
      });
      io.stdout(JSON.stringify(data, null, 2));
      return 0;
    }

    throw new Error(`Unknown command: ${cmd}. Run \`agentvideo --help\` to see available commands.`);
  } catch (err) {
    io.stderr(`Error: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
}
