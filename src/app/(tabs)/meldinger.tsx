import { Plassholder, Skjerm } from '@/components/skjerm';
import { antallUleste, meldinger } from '@/data/meldinger';

/**
 * Fanen «Meldinger».
 * Henvendelser, chat med kontoret og varsel om godkjente tilbud kommer her.
 */
export default function MeldingerSkjerm() {
  return (
    <Skjerm tittel="Meldinger">
      <Plassholder
        tittel={`Innboks: ${meldinger.length} meldinger, ${antallUleste()} uleste`}
        tekst="Nye henvendelser, chat med kontoret, påminnelser og varsel når en kunde godtar et tilbud. Data ligger i src/data/meldinger.ts."
      />
    </Skjerm>
  );
}
