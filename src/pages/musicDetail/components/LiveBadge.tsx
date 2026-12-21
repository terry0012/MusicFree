import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useBreathe } from '@/components/hooks/useBreathe';
import { Text } from '@/components/ui/Text';
import { PlaybackState, usePlaybackState } from '@/core/player';
import { radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';

/** 状点直径：组件自有几何量 */
const DOT = 6;
/** 胶囊底色相对强调色的不透明度（沿 Tag 的「同色低透明底」做法） */
const BG_ALPHA = 0.18;

/**
 * 直播状态胶囊（沉浸播放页，替代进度条右端的总时长）：
 * 在播 → LIVE（强调色、状点呼吸）；加载 / 缓冲 → 连接中；暂停 / 停止 → 已暂停；出错 → 已断开（灰、点静止）
 */
export const LiveBadge = memo(function LiveBadgeBase() {
    const t = useT();
    const colors = useColors();
    const state = usePlaybackState();
    const playing = state === PlaybackState.Playing;
    const connecting =
        state === PlaybackState.Loading || state === PlaybackState.Buffering;
    const breathe = useBreathe(playing);

    let label = t('musicDetail.live.paused');
    if (playing) {
        label = t('media.liveTag');
    } else if (connecting) {
        label = t('musicDetail.live.connecting');
    } else if (state === PlaybackState.Error) {
        label = t('musicDetail.live.disconnected');
    }
    const active = playing || connecting;
    return (
        <View
            accessible
            accessibilityLabel={label}
            style={[
                styles.pill,
                {
                    backgroundColor: active
                        ? colord(colors.coverAccent)
                              .alpha(BG_ALPHA)
                              .toRgbString()
                        : colors.coverBorder,
                },
            ]}
        >
            <Animated.View
                style={[
                    styles.dot,
                    {
                        backgroundColor: active
                            ? colors.coverAccent
                            : colors.coverTextSecondary,
                    },
                    breathe,
                ]}
            />
            <Text
                size="xs"
                color={active ? 'coverAccent' : 'coverTextSecondary'}
            >
                {label}
            </Text>
        </View>
    );
});

const styles = StyleSheet.create({
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        paddingHorizontal: space.sm,
        borderRadius: radius.full,
    },
    dot: {
        width: DOT,
        height: DOT,
        borderRadius: DOT / 2,
    },
});
