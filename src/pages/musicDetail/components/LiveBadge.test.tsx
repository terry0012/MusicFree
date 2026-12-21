/**
 * 直播状态胶囊：随播放状态切换文案（LIVE / 连接中 / 已暂停 / 已断开）
 */
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { LiveBadge } from './LiveBadge';

const mockState = { value: 'playing' };

jest.mock('react-native-reanimated', () => ({
    __esModule: true,
    default: { View: 'AnimatedView' },
}));
jest.mock('@/components/hooks/useBreathe', () => ({ useBreathe: () => ({}) }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/core/player', () => ({
    PlaybackState: {
        Idle: 'idle',
        Loading: 'loading',
        Buffering: 'buffering',
        Playing: 'playing',
        Paused: 'paused',
        Stopped: 'stopped',
        Error: 'error',
    },
    usePlaybackState: () => mockState.value,
}));
jest.mock('@/design', () => ({
    radius: { full: 9999 },
    space: { xs: 4, sm: 8 },
    useColors: () => ({
        coverAccent: '#ff6f3c',
        coverBorder: '#333333',
        coverTextSecondary: '#cccccc',
    }),
}));
jest.mock('@/i18n', () => ({ useT: () => (key: string) => key }));

let renderer!: ReactTestRenderer;

function labelFor(state: string): unknown {
    mockState.value = state;
    act(() => {
        renderer = create(<LiveBadge />);
    });
    const label = renderer.root.findByType('Text' as never).props.children;
    act(() => renderer.unmount());
    return label;
}

it.each([
    ['playing', 'media.liveTag'],
    ['loading', 'musicDetail.live.connecting'],
    ['buffering', 'musicDetail.live.connecting'],
    ['paused', 'musicDetail.live.paused'],
    ['stopped', 'musicDetail.live.paused'],
    ['idle', 'musicDetail.live.paused'],
    ['error', 'musicDetail.live.disconnected'],
])('播放状态 %s → %s', (state, expected) => {
    expect(labelFor(state)).toBe(expected);
});
