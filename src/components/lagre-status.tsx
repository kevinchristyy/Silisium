import { ThemedText } from '@/components/themed-text';
import type { Lagrestatus } from '@/hooks/use-autolagring';
import { useTheme } from '@/hooks/use-theme';

/** «✓ Lagret på telefonen» under skjemaene som lagres automatisk. */
export function LagreStatus({ status }: { status: Lagrestatus }) {
  const theme = useTheme();
  if (status === 'ingen') return null;
  const tekst = {
    lagrer: 'Lagrer …',
    lagret: '✓ Lagret på telefonen',
    feil: 'Kunne ikke lagre. Prøv igjen.',
  }[status];
  const farge = status === 'feil' ? theme.danger : status === 'lagret' ? theme.success : theme.textSecondary;
  return (
    <ThemedText type="small" style={{ color: farge }} accessibilityLiveRegion="polite">
      {tekst}
    </ThemedText>
  );
}
