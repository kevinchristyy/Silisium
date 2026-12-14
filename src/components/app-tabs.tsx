import { NativeTabs } from 'expo-router/native-tabs';

import { Colors } from '@/constants/theme';
import { antallUleste, useInnboks } from '@/data/innboks';
import { antallNyeVarsler, useVarsler } from '@/data/varsler';

const farger = Colors.light;

/**
 * Fanelinjen nederst på iPhone og Android.
 * Rekkefølgen, navnene og fargene følger Figma-prototypen: I dag, Kalender, Meldinger og Meg.
 *
 * `name` må være lik navnet på ruten i src/app. «I dag» er mappen (idag), som har en egen
 * stack slik at befaringen kan åpnes inne i fanen.
 * `sf` er ikoner på iPhone (SF Symbols), `md` er ikoner på Android (Material Symbols).
 * Webversjonen av fanelinjen ligger i app-tabs.web.tsx.
 */
export default function AppTabs() {
  // Uleste meldinger og nye varsler om kundesvar (epic 8)
  const uleste = antallUleste(useInnboks()) + antallNyeVarsler(useVarsler());

  return (
    <NativeTabs
      backgroundColor={farger.tabBar}
      indicatorColor={farger.backgroundSelected}
      tintColor={farger.primary}
      badgeBackgroundColor={farger.badge}
      iconColor={{ default: farger.tabInactive, selected: farger.primary }}
      labelStyle={{
        default: { color: farger.tabInactive },
        selected: { color: farger.primary, fontWeight: '700' },
      }}>
      <NativeTabs.Trigger name="(idag)">
        <NativeTabs.Trigger.Label>I dag</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'list.bullet.clipboard', selected: 'list.bullet.clipboard.fill' }}
          md="assignment"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="kalender">
        <NativeTabs.Trigger.Label>Kalender</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="meldinger">
        <NativeTabs.Trigger.Label>Meldinger</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'bubble.left', selected: 'bubble.left.fill' }}
          md="chat_bubble"
        />
        <NativeTabs.Trigger.Badge hidden={uleste === 0}>{String(uleste)}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="meg">
        <NativeTabs.Trigger.Label>Meg</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person', selected: 'person.fill' }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
