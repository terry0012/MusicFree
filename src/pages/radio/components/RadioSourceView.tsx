import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { Loading } from '@/components/ui/Loading';
import { MediaList } from '@/components/ui/MediaList';
import { player } from '@/core/player';
import { useT } from '@/i18n';
import { mediaKey } from '@/utils/media';
import { MusicRow } from '@/widgets/MusicRow';

import { useRadioCategories } from '../hooks/useRadioCategories';
import { useRadioStations } from '../hooks/useRadioStations';
import { flattenCategories } from '../lib/categories';

import { CategoryRow } from './CategoryRow';

import type { Plugin } from '@/core/plugin';
import type { MusicItem } from '@/types';

/**
 * 单个电台源：分类行 + 该分类的电台列表 + 分页
 * 分类与电台列表两套查询独立：分类失败走全屏重试（它是列表的前提）；
 * 列表的失败 / 空只落在列表区，分类行常驻
 * 选中分类只存本视图（PluginSourcePager 保持各源挂载，切源不丢选择）；已选分类刷新后失效则回退首个
 */
export function RadioSourceView({ plugin }: { plugin: Plugin }) {
    const t = useT();
    const categoriesQuery = useRadioCategories(plugin);
    const categories = useMemo(
        () => flattenCategories(categoriesQuery.data),
        [categoriesQuery.data],
    );
    const [selectedId, setSelectedId] = useState<string>();
    const selected =
        categories.find(tag => tag.id === selectedId) ?? categories[0];

    const {
        stations,
        isLoading,
        isLoadingError,
        isRefetching,
        refetch,
        hasNextPage,
        isFetchingNextPage,
        isFetchNextPageError,
        fetchNextPage,
    } = useRadioStations(plugin, selected);

    const loadMore = useCallback(() => {
        // cancelRefetch:false —— 在途翻页时忽略重复触发，不打断在途请求
        fetchNextPage({ cancelRefetch: false }).catch(() => {});
    }, [fetchNextPage]);
    const refresh = useCallback(() => {
        refetch().catch(() => {});
    }, [refetch]);

    // 点电台 = 以当前已加载的电台为队列起播（同搜索结果的「播放并替换队列」）
    const playStation = useCallback(
        (item: MusicItem) => {
            player.replaceQueueAndPlay(item, stations).catch(() => {});
        },
        [stations],
    );
    const renderItem = useCallback(
        ({ item }: { item: MusicItem }) => (
            <MusicRow item={item} onPress={playStation} hideLiveTag />
        ),
        [playStation],
    );

    if (categoriesQuery.isLoading) {
        return <Loading variant="fullscreen" />;
    }
    if (categoriesQuery.isLoadingError) {
        return (
            <ContentUnavailable
                icon="triangle-alert"
                title={t('radio.tagLoadError')}
                action={{
                    label: t('common.retry'),
                    onPress: () => {
                        categoriesQuery.refetch();
                    },
                }}
                style={styles.fill}
            />
        );
    }
    if (!selected) {
        return (
            <ContentUnavailable
                icon="radio"
                title={t('radio.noTags')}
                style={styles.fill}
            />
        );
    }

    return (
        <View style={styles.root}>
            <CategoryRow
                categories={categories}
                selectedId={selected.id}
                onSelect={tag => setSelectedId(tag.id)}
            />
            <MediaList
                // 切分类重建：回顶 + 展示新分类首屏，不把旧分类结果留在新分类名下
                key={selected.id}
                data={stations}
                renderItem={renderItem}
                keyExtractor={mediaKey}
                isLoading={isLoading}
                isRefreshing={isRefetching}
                onRefresh={refresh}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                onEndReached={loadMore}
                isFetchNextPageError={isFetchNextPageError}
                onRetryNextPage={loadMore}
                empty={
                    isLoadingError
                        ? {
                              icon: 'triangle-alert',
                              title: t('radio.loadError'),
                              action: {
                                  label: t('common.retry'),
                                  onPress: refresh,
                              },
                          }
                        : { icon: 'radio', title: t('radio.empty') }
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    fill: { flex: 1 },
});
