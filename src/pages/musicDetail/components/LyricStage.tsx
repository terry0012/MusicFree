import { memo } from 'react';

import { useIsLiveMusic } from '@/core/player';

import { LiveNowPlaying } from './LiveNowPlaying';
import { LyricView } from './LyricView';

/**
 * 歌词槽：直播流没有歌词，换成「正在播放」；其余照旧是歌词画布
 * 三处挂载点（竖屏 / 宽屏 / 分栏）共用这一个入口，直播判断只写这一处
 */
export const LyricStage = memo(function LyricStageBase({
    visible,
}: {
    /** 歌词画布此刻是否在屏幕上（翻页版停在封面页时传 false）；直播态不用 */
    visible?: boolean;
}) {
    const isLive = useIsLiveMusic();
    return isLive ? <LiveNowPlaying /> : <LyricView visible={visible} />;
});
