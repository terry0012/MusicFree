import { methodNormalizers, normalizeMediaItem } from './normalizer';

import type { MusicItem, PaginationResponse } from '@/types';

const stations = methodNormalizers.getRadioStations;
const categories = methodNormalizers.getRadioCategories;

function normalizeStations(raw: unknown): PaginationResponse<MusicItem> {
    return stations.normalizeResult!(raw, 'radio') as PaginationResponse<MusicItem>;
}

describe('getRadioStations 归一化', () => {
    it('每个电台强制 isLive:true 并盖 platform，插件自报 false 也不例外', () => {
        const result = normalizeStations({
            isEnd: false,
            data: [
                { id: 1, title: 'A', isLive: false, platform: 'other' },
                { id: 'b', title: 'B' },
            ],
        });
        expect(result.isEnd).toBe(false);
        expect(result.data).toEqual([
            { id: '1', title: 'A', isLive: true, platform: 'radio' },
            { id: 'b', title: 'B', isLive: true, platform: 'radio' },
        ]);
    });

    it('非数组 / 空返回 → 空列表且 isEnd 为 true', () => {
        expect(normalizeStations(undefined)).toEqual({ isEnd: true, data: [] });
        expect(normalizeStations({ data: 'x' })).toEqual({
            isEnd: true,
            data: [],
        });
        expect(stations.defaultResult()).toEqual({ isEnd: true, data: [] });
    });
});

describe('getRadioCategories 归一化', () => {
    it('复用推荐标签的结构归一：剔除无效 tag、数字 id 转字符串', () => {
        const result = categories.normalizeResult!(
            { pinned: [{ id: 1, title: '交通' }, { id: '' }, null] },
            'radio',
        );
        expect(result).toEqual({
            pinned: [{ id: '1', title: '交通' }],
            data: [],
        });
        expect(categories.defaultResult()).toEqual({});
    });
});

describe('isLive 字段清洗', () => {
    it('只认严格的 true：字符串 / 数字 / 对象这类脏值被剔掉', () => {
        expect(normalizeMediaItem({ id: 'a', isLive: true }, 'p').isLive).toBe(
            true,
        );
        for (const dirty of ['false', 'true', 1, {}, null, false]) {
            expect(
                'isLive' in normalizeMediaItem({ id: 'a', isLive: dirty }, 'p'),
            ).toBe(false);
        }
    });
});
