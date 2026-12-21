import { flattenCategories } from './categories';

describe('flattenCategories', () => {
    it('pinned 在前、再接各组，按 id 去重保首现', () => {
        expect(
            flattenCategories({
                pinned: [{ id: 'a', title: 'A' }],
                data: [
                    { title: 'g1', data: [{ id: 'b' }, { id: 'a', title: 'dup' }] },
                    { data: [{ id: 'c' }] },
                ],
            }),
        ).toEqual([{ id: 'a', title: 'A' }, { id: 'b' }, { id: 'c' }]);
    });

    it('缺省 / 空结果 → 空数组', () => {
        expect(flattenCategories(undefined)).toEqual([]);
        expect(flattenCategories({})).toEqual([]);
    });
});
