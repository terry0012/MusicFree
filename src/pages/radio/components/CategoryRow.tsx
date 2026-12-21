import { StyleSheet } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { Chip } from '@/components/ui/Chip';
import { space } from '@/design';
import { useGutterExtra } from '@/hooks/useContentColumn';
import { firstNonBlank } from '@/utils/text';

import type { RecommendTag } from '@/types';

interface CategoryRowProps {
    categories: readonly RecommendTag[];
    selectedId: string;
    onSelect(tag: RecommendTag): void;
}

/**
 * 电台分类行：横滚单选 Chip
 * 用 GH ScrollView：横滑（含快速 fling）由 GH 原生拦截，tab-view pager 拿不到 → 不误切源
 */
export function CategoryRow({
    categories,
    selectedId,
    onSelect,
}: CategoryRowProps) {
    // 平板：首个 chip 与页面内容线（32）对齐；手机 undefined、沿用 16
    const gutterExtra = useGutterExtra();
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={
                gutterExtra ? [styles.track, gutterExtra] : styles.track
            }
        >
            {categories.map(tag => (
                <Chip
                    key={tag.id}
                    label={firstNonBlank(tag.title) ?? tag.id}
                    selected={tag.id === selectedId}
                    onPress={() => onSelect(tag)}
                />
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    // 横向 ScrollView 在竖直 flex 列里默认纵向撑满，flexGrow:0 让它只占内容高
    scroll: {
        flexGrow: 0,
    },
    track: {
        gap: space.sm,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        alignItems: 'center',
    },
});
