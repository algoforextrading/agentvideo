import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCli } from '../src/index.js';

describe('agentvideo CLI', () => {
  it('supports login, pricing, mcp-config, embed, pull, search, clip, and safe dry-run translate', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'avp-cli-test-'));
    const cfgPath = join(tmp, 'config.json');
    const calls: Array<{ url: string; method: string; body?: string }> = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      calls.push({ url, method: init?.method ?? 'GET', body: typeof init?.body === 'string' ? init.body : undefined });
      if (url.endsWith('/v1/agents/signup')) {
        return new Response(
          JSON.stringify({
            tenant: { id: 'ten_ag1', name: 'CLI Bot' },
            apiKey: { rawKey: 'avp_agent_auto123', prefix: 'avp_agent_' },
            claimUrl: 'https://agentvideo.dev/studio?claim=clm_abc',
            mcp: { url: 'https://agentvideo.dev/mcp' },
          }),
          { status: 201 },
        );
      }
      if (url.includes('/v1/events/ack')) {
        return new Response(JSON.stringify({ ok: true, ackedCount: 1 }), { status: 200 });
      }
      if (url.includes('/v1/events')) {
        return new Response(
          JSON.stringify({
            events: [{ seq: 7, id: 'evt_7', event: 'video.ready', resourceId: 'vid_1', createdAt: 1700000000 }],
            nextCursor: 7,
            hasMore: false,
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/v1/pricing')) {
        return new Response(JSON.stringify({ currency: 'USD', mcpToolsCount: 19 }), { status: 200 });
      }
      if (url.endsWith('/v1/videos/pull')) {
        return new Response(JSON.stringify({ video: { id: 'vid_1', status: 'queued' } }), { status: 201 });
      }
      if (url.includes('/v1/videos/search?q=thirds')) {
        return new Response(JSON.stringify({ hits: [{ videoId: 'vid_1', startSec: 12 }] }), { status: 200 });
      }
      if (url.endsWith('/v1/videos/vid_1/clips')) {
        return new Response(JSON.stringify({ clipId: 'clp_1', shareUrl: 'https://agentvideo.dev/clip/clp_1' }), { status: 201 });
      }
      if (url.endsWith('/v1/videos/vid_1/translate')) {
        return new Response(JSON.stringify({ dryRun: true, estimatedCostCents: 115 }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const exec = async (args: string[]) => {
      const out: string[] = [];
      const err: string[] = [];
      const code = await runCli(args, {
        stdout: (l) => out.push(l),
        stderr: (l) => err.push(l),
        fetchImpl: mockFetch,
        env: {},
        configPath: cfgPath,
      });
      return { code, out: out.join('\n'), err: err.join('\n') };
    };

    try {
      expect((await exec(['--version'])).out).toContain('agentvideo 1.0.0');
      expect((await exec(['pricing'])).out).toContain('"mcpToolsCount": 19');
      expect((await exec(['mcp-config', 'claude'])).out).toContain('https://agentvideo.dev/mcp');
      expect((await exec(['embed', 'vid_1', '--accent', '#0066FF'])).out).toContain('<avp-player');

      // Zero-human agent signup saves key & prints claimUrl
      const su = await exec(['signup', '--name', 'CLI Bot']);
      expect(su.code).toBe(0);
      expect(su.out).toContain('avp_agent_auto123');
      expect(su.out).toContain('studio?claim=clm_abc');

      // Pull durable offline events and ack cursor
      const ev = await exec(['events', '--unacked', '--ack']);
      expect(ev.code).toBe(0);
      expect(ev.out).toContain('video.ready');
      expect(ev.out).toContain('(acknowledged)');

      expect((await exec(['login', '--key', 'avp_live_testkey'])).code).toBe(0);
      expect((await exec(['pull', 'https://cdn.example.com/a.mp4', '--title', 'Demo'])).out).toContain('vid_1');
      expect((await exec(['search', 'thirds'])).out).toContain('"startSec": 12');
      expect((await exec(['clip', 'vid_1', '12', '28'])).out).toContain('clp_1');

      // Translate defaults to dryRun: true unless --confirm is passed!
      const tr = await exec(['translate', 'vid_1', '--lang', 'es']);
      expect(tr.code).toBe(0);
      const trCall = calls.find((c) => c.url.endsWith('/translate'))!;
      expect(JSON.parse(trCall.body!).dryRun).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
