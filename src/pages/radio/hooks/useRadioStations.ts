import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { pluginQueryKey } from '@/core/plugin';
import { mediaKey } from '@/utils/media';

import type { Plugin } from '@/core/plugin';
import type { MusicItem, PaginationResponse, RecommendTag } from '@/types';

/** 无数据时的稳定空引用，避免每次渲染新数组触发下游重渲染 */
const EMPTY_STATIONS: readonly MusicItem[] = [];

/**
 * 单个电台源、指定分类的电台（getRadioStations 分页）
 * category 缺省（分类未就绪）→ 不请求；仅 isEnd 显式 false 才取下一页
 * 按 platform + hash + categoryId 缓存 → 切分类独立缓存、切回复用
 * 各页拼接后按 mediaKey 去重（保首现）——聚合插件常跨页返回同 id
 */
export function useRadioStations(
    plugin: Plugin,
    category: RecommendTag | undefined,
) {
    const query = useInfiniteQuery({
        queryKey: pluginQueryKey(
            plugin.platform,
            'radioStations',
            plugin.hash,
            category?.id,
        ),
        enabled: category != null,
        initialPageParam: 1,
        queryFn: ({
            pageParam,
        }): Promise<PaginationResponse<MusicItem> | null> =>
            category
                ? plugin.methods.getRadioStations(category, pageParam)
                : Promise.resolve(null),
        getNextPageParam: (last, all) =>
            last?.isEnd === false ? all.length + 1 : undefined,
        staleTime: 0,
    });
    const { data } = query;
    const stations = useMemo<readonly MusicItem[]>(() => {
        if (!data) {
            return EMPTY_STATIONS;
        }
        const seen = new Set<string>();
        const out: MusicItem[] = [];
        for (const page of data.pages) {
            for (const item of page?.data ?? []) {
                const key = mediaKey(item);
                if (!seen.has(key)) {
                    seen.add(key);
                    out.push(item);
                }
            }
        }
        return out;
    }, [data]);
    return { ...query, stations };
}
