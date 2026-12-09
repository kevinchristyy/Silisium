import { Alert, Platform } from 'react-native';

/**
 * Spør brukeren før noe viktig skjer, for eksempel før et tilbud sendes.
 * Svarer `true` hvis brukeren trykker på knappen med `okTekst`.
 *
 * På telefonen brukes den vanlige dialogen (Alert). På web finnes ikke den,
 * så der bruker vi nettleserens egen bekreftelse.
 */
export function bekreft(tittel: string, melding: string, okTekst = 'OK'): Promise<boolean> {
  if (Platform.OS === 'web') {
    const nettleser = globalThis as { confirm?: (tekst: string) => boolean };
    return Promise.resolve(nettleser.confirm?.(`${tittel}\n\n${melding}`) ?? false);
  }
  return new Promise((svar) => {
    Alert.alert(
      tittel,
      melding,
      [
        { text: 'Avbryt', style: 'cancel', onPress: () => svar(false) },
        { text: okTekst, onPress: () => svar(true) },
      ],
      { cancelable: true, onDismiss: () => svar(false) },
    );
  });
}
