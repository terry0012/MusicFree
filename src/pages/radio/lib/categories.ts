import type { RecommendPlaylistTagsResult, RecommendTag } from '@/types';

/**
 * 分类结果拍平成单行 Chip：pinned 在前、再接各组，按 id 去重保首现
 * 电台分类通常不多，不像推荐歌单那样另开「全部分类」面板
 */
export function flattenCategories(
    result: RecommendPlaylistTagsResult | undefined,
): RecommendTag[] {
    const seen = new Set<string>();
    const out: RecommendTag[] = [];
    const push = (tag: RecommendTag) => {
        if (!seen.has(tag.id)) {
            seen.add(tag.id);
            out.push(tag);
        }
    };
    result?.pinned?.forEach(push);
    result?.data?.forEach(group => group.data.forEach(push));
    return out;
}
