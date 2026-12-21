import { useEffect } from 'react';
import {
    Easing,
    cancelAnimation,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';

/** 一次明 → 暗（或反向）的时长；来回一圈 = 两倍 */
const HALF_PERIOD_MS = 1000;

/**
 * 呼吸：不透明度在 [min, 1] 间缓慢往返，表达「正在进行」（直播中的 LIVE 点、迷你条进度线）
 * active=false 或系统开了「减少动态效果」→ 静止在 rest 不透明度（默认 1；不闪、不循环）
 * 只动 opacity（原生驱动，不触发布局），返回的样式挂在 Animated.View 上
 */
export function useBreathe(active: boolean, min = 0.35, rest = 1) {
    const reduced = useReducedMotion();
    const opacity = useSharedValue(rest);
    const animating = active && !reduced;
    useEffect(() => {
        if (animating) {
            // 呼吸恒从最亮起步往 min 走：rest 只表示静止态，不能当起点（否则 rest===min 时动画原地不动）
            opacity.value = 1;
            opacity.value = withRepeat(
                withTiming(min, {
                    duration: HALF_PERIOD_MS,
                    easing: Easing.inOut(Easing.ease),
                }),
                -1,
                true,
            );
        } else {
            cancelAnimation(opacity);
            opacity.value = rest;
        }
        return () => cancelAnimation(opacity);
    }, [animating, min, rest, opacity]);
    return useAnimatedStyle(() => ({ opacity: opacity.value }));
}
