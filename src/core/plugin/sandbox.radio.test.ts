/**
 * 电台协议经沙箱编译：插件实现的 getRadioCategories / getRadioStations 被探测为 supportedMethods，
 * 并具备 radio 能力；宿主向插件声明 env.capabilities.radio
 */
jest.mock('cheerio', () => ({}));
jest.mock('webdav', () => ({}));
jest.mock('@/infra/device', () => ({
    appVersion: '1.0.0-test',
    os: 'android',
}));

import { capabilitiesOf } from './capabilities';
import { compile, createSandboxEnv } from './sandbox';

const SOURCE = `
module.exports = {
    platform: 'demo-radio',
    async getRadioCategories() { return { pinned: [{ id: 'cn' }] }; },
    async getRadioStations() { return { isEnd: true, data: [] }; },
};`;

describe('sandbox · 电台方法探测', () => {
    it('探测出两个电台方法并得到 radio 能力', () => {
        const result = compile(SOURCE, createSandboxEnv(() => ({})));
        expect(result.supportedMethods).toEqual(
            expect.arrayContaining(['getRadioCategories', 'getRadioStations']),
        );
        expect(capabilitiesOf(new Set(result.supportedMethods as never[]))).toContain(
            'radio',
        );
    });

    it('宿主声明 env.capabilities.radio', () => {
        expect(createSandboxEnv(() => ({})).capabilities.radio).toBe(true);
    });
});
