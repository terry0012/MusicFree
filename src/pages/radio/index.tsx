import { useCallback } from 'react';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { RADIO_METHODS } from '@/core/plugin';
import { useBackAction } from '@/hooks/useBackAction';
import { useT } from '@/i18n';
import { MusicBar } from '@/widgets/MusicBar';
import { PluginSourcePager } from '@/widgets/PluginSourcePager';

import { RadioSourceView } from './components/RadioSourceView';

import type { Plugin } from '@/core/plugin';

/** 电台页：源 TabBar 横滑切源 + 每源「分类行 + 电台列表」 */
export default function RadioScreen() {
    const t = useT();
    const back = useBackAction();
    const renderSource = useCallback(
        (plugin: Plugin) => <RadioSourceView plugin={plugin} />,
        [],
    );
    return (
        <Screen edges={[]}>
            <AppBar leading={back} title={t('radio.title')} />
            <PluginSourcePager
                methods={RADIO_METHODS}
                renderSource={renderSource}
            />
            <MusicBar />
        </Screen>
    );
}
