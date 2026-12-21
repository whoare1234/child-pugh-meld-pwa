import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/**
 * 同步 Android 状态栏文字明暗与深色模式
 */
export async function syncStatusBar(isDark: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    });
    await StatusBar.setBackgroundColor({
      color: isDark ? '#020617' : '#f8fafc',
    });
  } catch {
    // Web 或部分 ROM 不支持时静默忽略
  }
}

/**
 * 轻触觉反馈（可在设置中关闭）
 */
export async function triggerHaptic(enabled: boolean): Promise<void> {
  if (!enabled || !Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // 忽略震动权限/设备不支持
  }
}

/**
 * 注册 Android 物理/手势返回键监听，返回解绑函数
 */
export function registerBackButton(onBack: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  App.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      App.exitApp();
    }
  }).then((handle) => {
    if (removed) {
      handle.remove().catch(() => {});
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    removed = true;
    listenerHandle?.remove().catch(() => {});
  };
}
