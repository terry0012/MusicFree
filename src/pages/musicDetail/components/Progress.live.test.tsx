/**
 * 直播流（电台）：进度条铺满且禁用拖动，右侧以 LIVE 取代总时长
 */
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { Progress } from './Progress';

const mockProgress = { position: 75, duration: 0, buffered: 0 };

jest.mock('@/widgets/cast/CastTargetLabel', () => ({
    CastTargetLabel: () => null,
}));
jest.mock('./LiveBadge', () => ({ LiveBadge: 'LiveBadge' }));
jest.mock('@/components/ui/SeekBar', () => ({ SeekBar: 'SeekBar' }));
jest.mock('@/components/ui/Text', () => ({ Text: 'Text' }));
jest.mock('@/core/player', () => ({
    player: { seekTo: jest.fn(() => Promise.resolve()) },
    useProgress: () => mockProgress,
    useIsLiveMusic: () => true,
}));
jest.mock('@/design', () => ({
    space: { sm: 8 },
    useColors: () => ({
        coverBorder: '#000',
        coverAccent: '#000',
        coverText: '#ffffff',
    }),
}));
jest.mock('@/i18n', () => ({ useT: () => (key: string) => key }));

let renderer!: ReactTestRenderer;

beforeEach(() => {
    act(() => {
        renderer = create(<Progress />);
    });
});

afterEach(() => {
    act(() => renderer.unmount());
});

it('SeekBar 铺满、禁用拖动', () => {
    const bar = renderer.root.findByType('SeekBar' as never);
    expect(bar.props.disabled).toBe(true);
    expect(bar.props.value).toBe(1);
    expect(bar.props.max).toBe(1);
});

it('时间行：左侧已收听时长，右侧是状态胶囊而非总时长', () => {
    const texts = renderer.root
        .findAllByType('Text' as never)
        .map(node => node.props.children);
    expect(texts).toEqual(['01:15']);
    expect(renderer.root.findAllByType('LiveBadge' as never)).toHaveLength(1);
});
