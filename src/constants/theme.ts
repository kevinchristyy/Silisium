/**
 * Farger, fonter og avstander for OneDev feltapp.
 *
 * Fargene er hentet fra Figma-prototypen («Silisium – Prototype OneDev feltapp»).
 * Prototypen har bare lyst tema, så appen bruker lyst tema på alle telefoner.
 * Mørkt tema kan legges til senere ved å fylle inn `Colors.dark` med egne verdier.
 */

import '@/global.css';

import { Platform } from 'react-native';

const lystTema = {
  /** Vanlig tekst */
  text: '#222222',
  /** Undertekst, for eksempel adresser og datoer */
  textSecondary: '#666666',
  /** Svak tekst, for eksempel seksjonsoverskrifter */
  textMuted: '#888888',
  /** Bakgrunnen på skjermene */
  background: '#FFFFFF',
  /** Kort og bokser (grå flate), for eksempel ukestatistikken på Meg */
  backgroundElement: '#F4F4F7',
  /** Rader i lister, for eksempel oppdragene på I dag */
  backgroundRow: '#FAFAFA',
  /** Valgt element, for eksempel valgt dag i kalenderen */
  backgroundSelected: '#E6E7F0',
  /** Kantlinjer på kort og felt */
  border: '#DDDDDD',
  /** Fanelinjen nederst */
  tabBar: '#F8F8FA',
  /** Kantlinjen over fanelinjen */
  tabBarBorder: '#E2E2E8',
  /** Ikoner og tekst på faner som ikke er valgt */
  tabInactive: '#8A8A8F',
  /** Rødt merke med antall uleste meldinger */
  badge: '#D93025',
  /** Hovedfarge: knapper, aktiv fane og avatar */
  primary: '#2B2D5C',
  /** Tekst oppå hovedfargen */
  onPrimary: '#FFFFFF',
  /** Lenker og markering av aktive felt */
  accent: '#3B7DD8',
  /** Bekreftelser, for eksempel «Tilbud godtatt» */
  success: '#1F7A3A',
  /** Lys grønn bakgrunn bak bekreftelser, for eksempel «✓ Sendt til Hansen» */
  successBackground: '#E8F5EC',
  /** Blå tekst i informasjonsbokser, for eksempel «✓ Hansen godtok avtalen» */
  info: '#1F5FAD',
  /** Lys blå bakgrunn bak informasjonsbokser */
  infoBackground: '#E8F1FC',
  /** Feil og advarsler */
  danger: '#A32D2D',
  /** Grønne hovedknapper, for eksempel «Lag tilbud» */
  action: '#2FA84F',
  /** Kanten rundt de grønne knappene */
  actionBorder: '#1F7A3A',
  /** «★ Prioritert» på befaringen */
  warning: '#B26A00',
  /** Kant rundt tekstfelt, for eksempel notatfeltet */
  inputBorder: '#BBBBBB',
  /** Plassholdertekst i tomme felt */
  placeholder: '#999999',
} as const;

export const Colors = {
  light: lystTema,
  dark: lystTema,
} as const;

export type ThemeColor = keyof typeof lystTema;

/**
 * Hver oppdragstype har sin egen farge, slik som i prototypen.
 * `tekst` brukes på teksten i etiketten og på kartnålen, `bakgrunn` er den lyse
 * fargen bak teksten i etiketten.
 */
export const OppdragsFarger = {
  Befaring: { tekst: '#5B3FC4', bakgrunn: '#ECE6FF' },
  Oppfølging: { tekst: '#0F6E56', bakgrunn: '#DFF5F1' },
  Henvendelse: { tekst: '#A32D2D', bakgrunn: '#FDE4E4' },
  Arbeid: { tekst: '#8A5A00', bakgrunn: '#FFF0D1' },
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Hjørneradius på kort, knapper og felt (14 i prototypen) */
export const Radius = {
  small: 8,
  card: 14,
  pill: 999,
} as const;

/** Plass nederst slik at innholdet ikke havner bak fanelinjen */
export const BottomTabInset = Platform.select({ ios: 50, android: 80, web: 72 }) ?? 0;
export const MaxContentWidth = 800;
