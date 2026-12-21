/**
 * 流类型判定：插件声明的 streamType 优先（电台 HLS 常无 .m3u8 后缀），非法值与缺省回落到 URL 后缀推断
 */
import { SourceResolver } from './sourceResolver';

import type { SourceCache } from './sourceCache';
import type { IConfig } from '@/core/config';
import type { IMediaMeta } from '@/core/mediaMeta';
import type { IPluginManager, Plugin } from '@/core/plugin';
import type { MediaSource, MusicItem, QualityKey } from '@/types';

jest.mock('@/native/audioEngine', () => ({
    StreamType: { Progressive: 'progressive', Hls: 'hls', Dash: 'dash' },
}));

jest.mock('@/infra/storage', () => ({
    getOrCreateMMKV: () => ({}),
    getObject: () => undefined,
    setObject: () => true,
}));

// 网络恒为非流量，流量闸放行
jest.mock('@/infra/network', () => ({
    getNetworkClass: () => Promise.resolve('nonCellular'),
    onNetworkClassChange: (cb: (n: string) => void) => {
        cb('nonCellular');
        return () => undefined;
    },
}));

jest.mock('@dr.pogodin/react-native-fs', () => ({
    exists: () => Promise.resolve(false),
}));

jest.mock('@/infra/timer', () => {
    class TimeoutError extends Error {}
    return {
        TimeoutError,
        delay: () => Promise.resolve(),
        withTimeout: <T>(promise: Promise<T>) => promise,
    };
});

const baseItem = { platform: 'demo', id: 's1', title: 't' } as MusicItem;

function createResolver(
    getMediaSource?: (q: QualityKey) => MediaSource | null,
) {
    const plugin = getMediaSource
        ? ({
              supportedMethods: new Set(['getMediaSource']),
              methods: {
                  getMediaSource: async (_m: MusicItem, q: QualityKey) =>
                      getMediaSource(q),
              },
          } as unknown as Plugin)
        : undefined;
    const cache = {
        rememberStreamType: () => undefined,
        resolveWith: async (
            _key: string,
            factory: () => Promise<{ resolved: unknown } | null>,
        ) => (await factory())?.resolved ?? null,
    } as unknown as SourceCache;
    return new SourceResolver({
        pluginManager: {
            pickSourcePlugin: () => plugin,
            getAll: () => [],
            isEnabled: () => true,
        } as unknown as IPluginManager,
        mediaMeta: { getLocalFiles: () => [] } as unknown as IMediaMeta,
        config: {
            get: (key: string) =>
                key === 'basic.useCelluarNetworkPlay' ? true : undefined,
        } as unknown as IConfig,
        cache,
    });
}

describe('streamType 判定', () => {
    const typeOf = async (ms: MediaSource) => {
        const outcome = await createResolver(() => ms).resolve(
            baseItem,
            'standard',
        );
        return outcome.ok ? outcome.source.streamType : undefined;
    };

    it('插件声明 hls：URL 无 .m3u8 后缀也走 hls', async () => {
        expect(
            await typeOf({ url: 'https://r.example/live?id=1', streamType: 'hls' }),
        ).toBe('hls');
    });

    it('声明优先于后缀：.m3u8 声明为 progressive 则按声明', async () => {
        expect(
            await typeOf({
                url: 'https://r.example/a.m3u8',
                streamType: 'progressive',
            }),
        ).toBe('progressive');
    });

    it('未声明按后缀：.m3u8 → hls、.mpd → dash、其余 progressive', async () => {
        expect(await typeOf({ url: 'https://r.example/a.m3u8?t=1' })).toBe('hls');
        expect(await typeOf({ url: 'https://r.example/a.mpd' })).toBe('dash');
        expect(await typeOf({ url: 'https://r.example/stream' })).toBe(
            'progressive',
        );
    });

    it('非法声明值回落到后缀推断', async () => {
        expect(
            await typeOf({
                url: 'https://r.example/a.m3u8',
                streamType: 'rtmp' as never,
            }),
        ).toBe('hls');
    });

    it('内嵌 source[q] 同样采信声明', async () => {
        const resolver = createResolver();
        const item = {
            ...baseItem,
            source: {
                standard: { url: 'https://r.example/live', streamType: 'hls' },
            },
        } as MusicItem;
        const outcome = await resolver.resolve(item, 'standard');
        expect(outcome.ok && outcome.source.streamType).toBe('hls');
    });
});
