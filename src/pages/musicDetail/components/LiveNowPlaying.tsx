import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useStreamTitle } from '@/core/player';
import { space } from '@/design';
import { useT } from '@/i18n';

/**
 * 直播的歌词区：显示「正在播放」——流随码流带来的节目 / 曲目标题（ICY / ID3）
 * 流不带标题（或电台根本不发）→ 「暂无节目信息」；标题原样显示不拆分「歌手 - 歌名」
 */
export const LiveNowPlaying = memo(function LiveNowPlayingBase() {
    const t = useT();
    const title = useStreamTitle();
    return (
        <View style={styles.root}>
            {title ? (
                <>
                    <Text size="xs" color="coverTextSecondary">
                        {t('musicDetail.live.nowPlaying')}
                    </Text>
                    <Text
                        size="lg"
                        color="coverAccent"
                        numberOfLines={3}
                        style={styles.title}
                    >
                        {title}
                    </Text>
                </>
            ) : (
                <Text size="sm" color="coverTextSecondary">
                    {t('musicDetail.live.noProgramInfo')}
                </Text>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    root: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: space.xl,
        gap: space.xs,
    },
    title: {
        textAlign: 'center',
    },
});
