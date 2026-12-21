import { useQuery } from '@tanstack/react-query';

import { pluginQueryKey } from '@/core/plugin';

import type { Plugin } from '@/core/plugin';
import type { RecommendPlaylistTagsResult } from '@/types';

/**
 * 单个电台源的分类（getRadioCategories 单次拉取，无分页）
 * 按 platform + hash 缓存；staleTime:0 遵全局「推荐/榜单」易变约定——切回显缓存 + 后台刷新
 */
export function useRadioCategories(plugin: Plugin) {
    return useQuery<RecommendPlaylistTagsResult>({
        queryKey: pluginQueryKey(plugin.platform, 'radioCategories', plugin.hash),
        queryFn: () => plugin.methods.getRadioCategories(),
        staleTime: 0,
    });
}
