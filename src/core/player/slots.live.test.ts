/**
 * 直播流（电台）暂停后恢复：回到直播点（重建当前槽），而不是从暂停点续播旧缓冲；普通曲目仍原位续播
 */
const mockNative = { playWhenReady: false, stopped: false, state: 'idle' };

jest.mock('@/infra/device', () => ({ os: 'android' }));
jest.mock('@/native/audioEngine', () => ({
    audioEngine: {
        setup: jest.fn(async () => undefined),
        setAudio: jest.fn(
            async (_item: unknown, autoPlay: boolean) => {
                mockNative.playWhenReady = autoPlay;
                mockNative.stopped = false;
                mockNative.state = autoPlay ? 'playing' : 'paused';
            },
        ),
        setNext: jest.fn(async () => undefined),
        updateMeta: jest.fn(async () => undefined),
        reset: jest.fn(async () => undefined),
        play: jest.fn(async () => undefined),
        pause: jest.fn(async () => undefined),
        stop: jest.fn(async () => undefined),
        getPlayWhenReady: jest.fn(
            async () => mockNative.playWhenReady && !mockNative.stopped,
        ),
        getState: jest.fn(async () => mockNative.state),
        seekTo: jest.fn(async () => undefined),
        setRate: jest.fn(async () => undefined),
        setSourceResolver: jest.fn(() => () => undefined),
        onAudioEnd: jest.fn(() => () => undefined),
        onStarted: jest.fn(() => () => undefined),
        onError: jest.fn(() => () => undefined),
        onEmbeddedArtwork: jest.fn(() => () => undefined),
        onStreamTitle: jest.fn(() => () => undefined),
        onRemote: jest.fn(() => () => undefined),
        onStateChange: jest.fn(() => () => undefined),
        onProgress: jest.fn(() => () => undefined),
    },
    AudioErrorCode: {
        Source: 'E_SOURCE',
        Unsupported: 'E_UNSUPPORTED',
        Resolve: 'E_RESOLVE',
        Decode: 'E_DECODE',
        Unknown: 'E_UNKNOWN',
    },
    isStoppedRejection: (e: unknown) =>
        (e as { code?: unknown } | null)?.code === 'E_STOPPED',
    PlaybackState: {
        Idle: 'idle',
        Playing: 'playing',
        Paused: 'paused',
        Stopped: 'stopped',
    },
    RemoteCommand: {
        Next: 'next',
        Prev: 'prev',
        Stop: 'stop',
        Play: 'play',
        Pause: 'pause',
    },
    StreamType: { Progressive: 'progressive', Hls: 'hls', Dash: 'dash' },
}));
jest.mock('@/infra/timer', () => ({
    delay: () => new Promise<void>(() => undefined),
}));
// slots → sourceCache → infra/storage 全是原生依赖；slots 只用到其中一个纯函数
jest.mock('./sourceCache', () => ({
    sourceCacheKey: (item: { platform: string; id: string }, quality: string) =>
        `${item.platform}:${item.id}:${quality}`,
}));

import { audioEngine } from '@/native/audioEngine';

import { PlayQueue } from './queue';
import { SlotController } from './slots';
import { RepeatMode } from './types';

import type { SlotHooks } from './slots';
import type { SourceResolver } from './sourceResolver';
import type { AudioItem } from '@/native/audioEngine';
import type { MusicItem } from '@/types';

const engine = audioEngine as jest.Mocked<typeof audioEngine>;

const track = (id: string, extra: Record<string, unknown> = {}): MusicItem =>
    ({ platform: 'demo', id, title: `曲 ${id}`, ...extra } as MusicItem);

function makeController(
    items: MusicItem[],
    resolve: (...args: unknown[]) => Promise<unknown> = async () => ({
        ok: false,
    }),
) {
    const queue = new PlayQueue();
    queue.replace(items);
    const hooks: SlotHooks = {
        getRepeatMode: () => RepeatMode.Queue,
        getPreferredQuality: () => 'standard',
        stopOnError: () => false,
        onCurrentChange: jest.fn(),
        onPlaybackStarted: jest.fn(),
        onEmbeddedArtwork: jest.fn(),
        onStreamTitle: jest.fn(),
        onStateChange: jest.fn(),
        onProgress: jest.fn(),
        onPauseAfterCurrentChange: jest.fn(),
        onError: jest.fn(),
    };
    const controller = new SlotController({
        resolver: { resolve } as unknown as SourceResolver,
        cache: {
            getStreamType: () => undefined,
            invalidate: jest.fn(),
        } as never,
        queue,
        hooks,
    });
    return { controller, hooks };
}

async function flush(): Promise<void> {
    for (let i = 0; i < 20; i++) {
        await Promise.resolve();
    }
}

beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockNative, {
        playWhenReady: false,
        stopped: false,
        state: 'idle',
    });
});

describe('SlotController.resume · 直播流', () => {
    it('直播暂停后恢复：重建当前槽并起播，不走引擎原位 play', async () => {
        const { controller } = makeController([track('live', { isLive: true })]);
        await controller.setup();
        await controller.play(track('live', { isLive: true }));
        await controller.pause();
        engine.setAudio.mockClear();

        await controller.resume();

        expect(engine.setAudio).toHaveBeenCalledTimes(1);
        expect(engine.setAudio.mock.calls[0]?.[1]).toBe(true);
        expect(engine.play).not.toHaveBeenCalled();
    });

    it('普通曲目暂停后恢复：仍原位续播', async () => {
        const { controller } = makeController([track('song')]);
        await controller.setup();
        await controller.play(track('song'));
        await controller.pause();
        engine.setAudio.mockClear();

        await controller.resume();

        expect(engine.play).toHaveBeenCalledTimes(1);
        expect(engine.setAudio).not.toHaveBeenCalled();
    });
});

describe('SlotController · 直播标题', () => {
    const live = track('live', { isLive: true });
    const capturedStreamTitle = () => {
        const call = engine.onStreamTitle.mock.calls.at(-1);
        if (!call) {
            throw new Error('onStreamTitle 未注册');
        }
        return call[0];
    };

    it('按 slotId 找回完整曲目交给 Player；对不上账本的迟到事件忽略', async () => {
        const { controller, hooks } = makeController([live]);
        await controller.setup();
        await controller.play(live);
        const current = engine.setAudio.mock.calls.at(-1)?.[0] as AudioItem;

        capturedStreamTitle()(current, '周杰伦 - 晴天');
        await flush();
        expect(hooks.onStreamTitle).toHaveBeenCalledWith(live, '周杰伦 - 晴天');

        capturedStreamTitle()({ ...current, slotId: 9999 }, '旧流的标题');
        await flush();
        expect(hooks.onStreamTitle).toHaveBeenCalledTimes(1);
    });

    it('直播槽向原生要求绕过字节缓存（cacheByKey:false）', async () => {
        const resolve = jest.fn(async () => ({
            ok: true,
            source: {
                source: { url: 'https://r.example/live' },
                streamType: 'progressive',
                quality: 'standard',
            },
        }));
        const { controller } = makeController([live], resolve);
        await controller.setup();
        await controller.play(live);
        const resolver = engine.setSourceResolver.mock.calls.at(-1)?.[0];
        const audioItem = engine.setAudio.mock.calls.at(-1)?.[0] as AudioItem;

        const source = await resolver?.(audioItem);

        expect(source).toMatchObject({
            url: 'https://r.example/live',
            cacheByKey: false,
        });
    });
});

describe('SlotController · 直播不预取下一项', () => {
    it('当前曲是直播：不给原生 next；普通歌曲仍预取', async () => {
        const live = track('live', { isLive: true });
        const { controller } = makeController([live, track('b')]);
        await controller.setup();
        await controller.play(live);
        expect(engine.setAudio.mock.calls.at(-1)?.[2]).toBeNull();

        const song = track('a');
        const other = makeController([song, track('b')]);
        await other.controller.setup();
        await other.controller.play(song);
        expect(engine.setAudio.mock.calls.at(-1)?.[2]).not.toBeNull();
    });
});

describe('SlotController · 通知栏 / 耳机的远程播放', () => {
    const remote = (command: string) => {
        const call = engine.onRemote.mock.calls.at(-1);
        if (!call) {
            throw new Error('onRemote 未注册');
        }
        call[0]({ command } as never);
    };

    /** 起播后暂停（JS 意图 paused、原生也不在播），再模拟原生被远程恢复 */
    async function pausedThenRemotePlay(item: MusicItem) {
        const { controller } = makeController([item]);
        await controller.setup();
        await controller.play(item);
        await controller.pause();
        mockNative.playWhenReady = false;
        engine.setAudio.mockClear();
        mockNative.playWhenReady = true; // 原生已自行恢复
        remote('play');
        await flush();
    }

    it('直播：远程恢复后重建当前槽回到直播点，沿用原生意图(keepIntent)', async () => {
        await pausedThenRemotePlay(track('live', { isLive: true }));

        expect(engine.setAudio).toHaveBeenCalledTimes(1);
        expect(engine.setAudio.mock.calls[0]?.[3]).toBe(true);
    });

    it('普通歌曲：远程恢复只同步意图，不重建', async () => {
        await pausedThenRemotePlay(track('song'));

        expect(engine.setAudio).not.toHaveBeenCalled();
    });
});
