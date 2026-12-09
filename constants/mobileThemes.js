// The whole theme contract with the mobile app: 'light' or 'dark'
// (winners-chapel-mobile src/theme/themes.ts). Published app versions that
// predate 'light' show their light design for it, so no version breaks.
export const DEFAULT_MOBILE_THEME_ID = 'light';

export const MOBILE_THEMES = [
  {
    id: 'light',
    label: 'Light',
    description: 'Warm, bright surfaces.',
    icon: 'bi-sun',
    preview: ['#1B2340', '#D9A441', '#FCFBF7']
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Navy surfaces with gold highlights.',
    icon: 'bi-moon',
    preview: ['#08141A', '#18B7B2', '#17262D']
  }
];

export const MOBILE_THEME_IDS = MOBILE_THEMES.map((theme) => theme.id);

export function isValidMobileThemeId(themeId) {
  return typeof themeId === 'string' && MOBILE_THEME_IDS.includes(themeId);
}

export function resolveMobileThemeId(themeId) {
  return isValidMobileThemeId(themeId) ? themeId : DEFAULT_MOBILE_THEME_ID;
}
