import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { KODE_LENGDE } from '@/data/sms-tekst';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  verdi: string;
  onEndre: (verdi: string) => void;
  /** true gir rød kant, for eksempel etter feil kode */
  feil?: boolean;
  deaktivert?: boolean;
};

/**
 * Fire ruter for koden fra SMS-en, slik som på Figma-skjermen «4b · Nettside – godta avtalen».
 *
 * Bak rutene ligger ett usynlig tekstfelt. Da kan telefonen foreslå koden fra SMS-en
 * automatisk (autoComplete «one-time-code»), og skjermlesere leser det som ett felt.
 */
export function KodeFelt({ verdi, onEndre, feil = false, deaktivert = false }: Props) {
  const theme = useTheme();
  const felt = useRef<TextInputInstance>(null);
  const [fokus, setFokus] = useState(false);
  const aktivRute = Math.min(verdi.length, KODE_LENGDE - 1);

  return (
    <Pressable onPress={() => felt.current?.focus()} style={styles.rad} accessible={false} disabled={deaktivert}>
      {Array.from({ length: KODE_LENGDE }, (_, i) => {
        const kant = feil ? theme.danger : fokus && i === aktivRute ? theme.accent : theme.inputBorder;
        return (
          <View key={i} style={[styles.rute, { borderColor: kant, backgroundColor: theme.background }]}>
            <ThemedText style={styles.siffer}>{verdi[i] ?? ''}</ThemedText>
          </View>
        );
      })}
      <TextInput
        ref={felt}
        value={verdi}
        onChangeText={(tekst) => onEndre(tekst.replace(/\D/g, '').slice(0, KODE_LENGDE))}
        onFocus={() => setFokus(true)}
        onBlur={() => setFokus(false)}
        editable={!deaktivert}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={KODE_LENGDE}
        caretHidden
        accessibilityLabel={`Kode fra SMS-en, ${KODE_LENGDE} sifre`}
        style={styles.usynlig}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rad: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignSelf: 'flex-start',
  },
  rute: {
    width: 56,
    height: 64,
    borderWidth: 1.5,
    borderRadius: Radius.small + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  siffer: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: 700,
  },
  usynlig: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
    color: 'transparent',
  },
});
