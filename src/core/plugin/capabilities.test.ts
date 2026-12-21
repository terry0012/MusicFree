import { capabilitiesOf, RADIO_METHODS } from './capabilities';

describe('radio 能力', () => {
    it('分类与电台两个方法任一实现即具备', () => {
        expect(capabilitiesOf(new Set(['getRadioCategories']))).toEqual([
            'radio',
        ]);
        expect(capabilitiesOf(new Set(['getRadioStations']))).toEqual(['radio']);
        expect(capabilitiesOf(new Set(['search']))).not.toContain('radio');
    });

    it('电台源资格要求两个方法齐备', () => {
        expect(RADIO_METHODS).toEqual(['getRadioCategories', 'getRadioStations']);
    });
});
