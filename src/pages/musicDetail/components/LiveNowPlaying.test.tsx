/**
 * 直播的歌词区：有流标题 → 「正在播放」+ 标题；没有 → 「暂无节目信息」
 */
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { LiveNowPlaying } from './LiveNowPlaying';

const mockTitle = { value: null as string | null };

jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/core/player', () => ({ useStreamTitle: () => mockTitle.value }));
jest.mock('@/design', () => ({ space: { xs: 4, xl: 24 } }));
jest.mock('@/i18n', () => ({ useT: () => (key: string) => key }));

function texts(title: string | null): unknown[] {
    mockTitle.value = title;
    let renderer!: ReactTestRenderer;
    act(() => {
        renderer = create(<LiveNowPlaying />);
    });
    const out = renderer.root
        .findAllByType('Text' as never)
        .map(node => node.props.children);
    act(() => renderer.unmount());
    return out;
}

it('有标题：显示「正在播放」与标题原文', () => {
    expect(texts('周杰伦 - 晴天')).toEqual([
        'musicDetail.live.nowPlaying',
        '周杰伦 - 晴天',
    ]);
});

it('没有标题：显示暂无节目信息', () => {
    expect(texts(null)).toEqual(['musicDetail.live.noProgramInfo']);
});
