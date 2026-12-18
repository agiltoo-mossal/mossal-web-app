import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

export const ANDROID_APP_URL =
  'https://play.google.com/store/apps/details?id=com.agiltoo.mossall&pcampaignid=web_share';
export const IOS_APP_URL = 'https://apps.apple.com/sn/app/mossall/id6744442319';

type Platform = 'android' | 'ios' | 'other';

/** Page publique (sans connexion) envoyée par SMS aux collaborateurs. */
@Component({
  selector: 'app-download-app',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './download-app.component.html',
  styleUrls: ['./download-app.component.scss'],
})
export class DownloadAppComponent {
  readonly androidUrl = ANDROID_APP_URL;
  readonly iosUrl = IOS_APP_URL;
  readonly platform: Platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
}

export function detectPlatform(userAgent: string, maxTouchPoints = 0): Platform {
  if (/android/i.test(userAgent)) return 'android';
  // Les iPad récents se présentent comme un Mac avec écran tactile.
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  return 'other';
}
