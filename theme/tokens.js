/**
 * AgroMove design tokens.
 *
 * The identity comes from what the product does: move produce by road.
 * Field green carries the brand, maize yellow is the road-marking accent, and
 * statuses borrow produce colours so they stay distinct from each other.
 *
 * Screens read these through `useTheme().ui`. Do not hard-code hex values.
 */

/** Change the product name here; every screen reads it from this constant. */
export const BRAND = {
  name: 'AgroMove',
  tagline: 'From the farm gate to your door',
};

const light = {
  canvas: '#F0F3EA',
  surface: '#FFFFFF',
  sunken: '#E6EBDD',
  line: '#D5DDCA',

  ink: '#14251A',
  inkSoft: '#47584B',
  inkFaint: '#627165',

  // Solid brand fills. `on*` is the text/icon colour that sits on top.
  field: '#123D29',
  onField: '#FFFFFF',
  onFieldSoft: '#B9CFBF',
  fieldLine: 'rgba(255,255,255,0.16)',
  fieldTint: 'rgba(255,255,255,0.10)',

  primary: '#17613A',
  onPrimary: '#FFFFFF',
  // Brand colour for text and icons that sit on canvas or surface.
  link: '#17613A',

  maize: '#FFC72C',
  onMaize: '#2B2100',

  success: '#1F7A45', successSoft: '#DCEEDD',
  warning: '#8A5A00', warningSoft: '#FFEFC4',
  danger: '#B7321C', dangerSoft: '#FBE2DB',
  info: '#1B629E', infoSoft: '#DBE9F6',
  beet: '#77397A', beetSoft: '#F1E1F0',

  road: '#24332A',
  scrim: 'rgba(10,22,15,0.55)',
};

const dark = {
  canvas: '#0C1510',
  surface: '#15211A',
  sunken: '#1E2D24',
  line: '#2B3D31',

  ink: '#EEF4EA',
  inkSoft: '#AFBFB2',
  inkFaint: '#8B9C8F',

  field: '#17402C',
  onField: '#FFFFFF',
  onFieldSoft: '#B9CFBF',
  fieldLine: 'rgba(255,255,255,0.14)',
  fieldTint: 'rgba(255,255,255,0.09)',

  primary: '#23804C',
  onPrimary: '#FFFFFF',
  link: '#7FCF95',

  maize: '#FFC72C',
  onMaize: '#2B2100',

  success: '#7FCF95', successSoft: '#17382A',
  warning: '#FFD05A', warningSoft: '#3B2F10',
  danger: '#FF9580', dangerSoft: '#43201A',
  info: '#8CC3F2', infoSoft: '#16314A',
  beet: '#DDA3DF', beetSoft: '#3A213C',

  road: '#2A3A30',
  scrim: 'rgba(0,0,0,0.65)',
};

export const palettes = { light, dark };

/** 4pt spacing scale. `gutter` is the horizontal margin of every screen. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40, gutter: 20 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, full: 999 };

/** Smallest comfortable touch target. */
export const TOUCH = 48;

export const fontFamily = {
  400: 'Barlow-Regular',
  500: 'Barlow-Medium',
  600: 'Barlow-SemiBold',
  700: 'Barlow-Bold',
  display: 'BarlowCondensed-SemiBold',
  displayBold: 'BarlowCondensed-Bold',
};

export const fontAssets = {
  'Barlow-Regular': require('../assets/fonts/Barlow-Regular.ttf'),
  'Barlow-Medium': require('../assets/fonts/Barlow-Medium.ttf'),
  'Barlow-SemiBold': require('../assets/fonts/Barlow-SemiBold.ttf'),
  'Barlow-Bold': require('../assets/fonts/Barlow-Bold.ttf'),
  'BarlowCondensed-SemiBold': require('../assets/fonts/BarlowCondensed-SemiBold.ttf'),
  'BarlowCondensed-Bold': require('../assets/fonts/BarlowCondensed-Bold.ttf'),
};

/**
 * Custom fonts ship one file per weight, so `fontWeight` alone does nothing on
 * Android. These variants name the family directly.
 */
export const type = {
  hero: { fontFamily: fontFamily.displayBold, fontSize: 44, lineHeight: 46 },
  display: { fontFamily: fontFamily.displayBold, fontSize: 34, lineHeight: 37 },
  title: { fontFamily: fontFamily.displayBold, fontSize: 27, lineHeight: 31 },
  heading: { fontFamily: fontFamily.display, fontSize: 22, lineHeight: 26 },
  figure: { fontFamily: fontFamily.displayBold, fontSize: 22, lineHeight: 26 },
  body: { fontFamily: fontFamily[400], fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fontFamily[600], fontSize: 16, lineHeight: 22 },
  small: { fontFamily: fontFamily[400], fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: fontFamily[600], fontSize: 14, lineHeight: 19 },
  label: { fontFamily: fontFamily[500], fontSize: 13, lineHeight: 17 },
  button: { fontFamily: fontFamily[600], fontSize: 16, lineHeight: 20 },
};

export const shadow = {
  none: {},
  card: {
    shadowColor: '#14251A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  raised: {
    shadowColor: '#14251A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
};
