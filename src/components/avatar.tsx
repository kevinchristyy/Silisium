import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import { type Kunde, kunder } from '@/data/oppdrag';

type AvatarProps = {
  /** Bokstavene i sirkelen, for eksempel «MO» eller «LB» */
  initialer: string;
  farge: string;
  størrelse?: number;
};

/** Den runde avataren med initialer foran en chat eller en kunde, slik som i prototypen. */
export function Avatar({ initialer, farge, størrelse = 44 }: AvatarProps) {
  return (
    <View
      style={[styles.avatar, { backgroundColor: farge, width: størrelse, height: størrelse }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      <ThemedText style={[styles.initialer, { fontSize: størrelse * 0.36, lineHeight: størrelse * 0.46 }]}>
        {initialer}
      </ThemedText>
    </View>
  );
}

/** Fargene kundene får, i samme rekkefølge som i testdataene */
const KUNDEFARGER = ['#A32D2D', '#5B3FC4', '#0F6E56', '#8A5A00', '#1F5FAD', '#6B4E9B', '#2F7D6B', '#9A4F2E'];

/** Avataren for en kunde: forbokstavene i navnet og en fast farge. */
export function KundeAvatar({ kunde, størrelse }: { kunde: Kunde; størrelse?: number }) {
  const initialer = kunde.navn
    .split(' ')
    .map((del) => del.charAt(0).toUpperCase())
    .join('')
    .slice(0, 2);
  const indeks = Math.max(0, kunder.findIndex((k) => k.id === kunde.id));
  return <Avatar initialer={initialer} farge={KUNDEFARGER[indeks % KUNDEFARGER.length]} størrelse={størrelse} />;
}

const styles = StyleSheet.create({
  avatar: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialer: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
});
