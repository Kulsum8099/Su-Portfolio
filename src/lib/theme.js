import { FONTS } from '../../shared/cms/fonts.js';

const SHADOWS = {
  paper: { sm: '4px 4px 0 rgb(0 0 0 / .14)', md: '12px 6px 0 rgb(0 0 0 / .12)', lg: '20px 12px 0 rgb(0 0 0 / .1)' },
  soft: { sm: '0 4px 12px rgb(0 0 0 / .1)', md: '0 10px 28px rgb(0 0 0 / .12)', lg: '0 18px 44px rgb(0 0 0 / .14)' },
  none: { sm: 'none', md: 'none', lg: 'none' },
};
const NAV_SHADOWS = {
  none: 'none', soft: '0 4px 16px rgb(0 0 0 / .1)', medium: '0 8px 24px -4px rgb(0 0 0 / .25)', strong: '0 14px 40px -4px rgb(0 0 0 / .42)',
};
const COLORS = { page: 'page', surface: 'surface', ink: 'ink', inkSoft: 'ink-soft', gridLine: 'grid-line', accent: 'accent', highlight: 'highlight', dark: 'dark', pink: 'pink', blue: 'blue', yellow: 'yellow', lemon: 'lemon', green: 'green', purple: 'purple' };

export const withAlpha = (hex, percent) => `${hex || '#ffffff'}${Math.round((percent / 100) * 255).toString(16).padStart(2, '0')}`;

/** Dark text on light colours, white on dark ones. */
export function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#1c1c1c' : '#ffffff';
}

/** CSS variables for everything set in Appearance and Navigation. */
export function themeVariables({ theme, navigation: nav }) {
  const shadow = SHADOWS[theme.shadow];
  return {
    ...Object.fromEntries(Object.entries(COLORS).filter(([key]) => theme[key]).map(([key, name]) => [`--${name}`, theme[key]])),
    '--on-accent': readableOn(theme.accent || '#2563eb'),
    '--on-highlight': readableOn(theme.highlight || '#e0fd72'),
    '--font-heading': FONTS[theme.headingFont].stack,
    '--font-body': FONTS[theme.bodyFont].stack,
    '--font-accent': FONTS[theme.accentFont].stack,
    '--heading-case': theme.headingCase,
    '--heading-weight': theme.headingWeight,
    '--heading-scale': theme.headingSize / 100,
    '--text-scale': theme.textSize / 100,
    '--r': theme.radius / 100,
    '--tilt': theme.tilt / 100,
    '--shadow-sm': shadow.sm,
    '--shadow-md': shadow.md,
    '--shadow-lg': shadow.lg,
    '--nav-edge': `${nav.edge}px`,
    '--nav-blur': `${nav.blur}px`,
    '--nav-gap': `${nav.gap}px`,
    '--nav-pad': `${nav.padding}px`,
    '--nav-radius': `${nav.radius}px`,
    '--nav-icon': `${nav.iconSize}px`,
    '--nav-fill': withAlpha({ smoke: '#15171c', solid: theme.surface }[nav.style] ?? '#ffffff', nav.style === 'solid' ? 100 : nav.opacity),
    '--nav-ink': nav.style === 'smoke' ? '#ffffff' : nav.style === 'solid' ? readableOn(theme.surface || '#ffffff') : '#1c1c1c',
    '--nav-border': nav.border ? withAlpha(nav.borderColor, nav.borderOpacity) : 'transparent',
    '--nav-shadow': NAV_SHADOWS[nav.shadow],
    '--nav-active': nav.activeColor || theme.ink,
    '--nav-on-active': readableOn(nav.activeColor || theme.ink || '#252525'),
  };
}
