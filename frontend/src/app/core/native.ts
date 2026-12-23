import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import type { Router } from '@angular/router';
import { NATIVE_REDIRECT } from './oidc';

/** Trang gốc: trang đăng nhập và trang chủ của từng vai. Bấm Back ở đây thì thoát app. */
const ROOT_PATH = /^\/(login|owner|teacher|parent|student|admin)?\/?$/;

/** Phần chỉ chạy trong app đóng gói (Android). Trên web không làm gì. */
export function setupNative(): void {
  if (!Capacitor.isNativePlatform()) return;

  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack && !ROOT_PATH.test(location.pathname)) history.back();
    else void App.exitApp();
  });

  followThemeMode();
}

/** Keycloak mở trong trình duyệt của máy rồi gọi lại app bằng địa chỉ riêng. */
export function listenForLogin(router: Router): void {
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('appUrlOpen', ({ url }) => {
    if (!url.startsWith(NATIVE_REDIRECT)) return;
    void Browser.close().catch(() => undefined);
    void router.navigateByUrl('/auth/callback' + url.slice(NATIVE_REDIRECT.length));
  });
}

/** Chữ và icon trên thanh trạng thái đổi theo chế độ sáng/tối đang chọn trong app. */
function followThemeMode(): void {
  const root = document.documentElement;
  const apply = () => {
    const mode = root.dataset['mode'];
    if (!mode) return;
    const style = mode === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
    void SystemBars.setStyle({ style });
  };
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  apply();
}
