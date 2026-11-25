import { NativeTabs } from 'expo-router/native-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform } from 'react-native';
import { useAppTheme } from '@/theme/ThemeContext';

export default function TabsLayout() {
  const { colors, isDark } = useAppTheme();

  return (
    <NativeTabs
      tintColor={colors.emerald}
      backgroundColor={colors.tabBarBg}
      indicatorColor={colors.tabBarIndicator}
      blurEffect={Platform.OS === 'ios' ? (isDark ? 'systemMaterialDark' : 'systemMaterialLight') : undefined}
      labelStyle={{
        default: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
        selected: { color: colors.emerald, fontSize: 11, fontWeight: '700' },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Dashboard</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }}
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="grid-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="grid" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="analysis">
        <NativeTabs.Trigger.Label>Analysis</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }}
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="bar-chart-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="bar-chart" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="trades">
        <NativeTabs.Trigger.Label>Journal</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'book', selected: 'book.fill' }}
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="book-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="book" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="backtest">
        <NativeTabs.Trigger.Label>Markets</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'chart.xyaxis.line', selected: 'chart.xyaxis.line' }}
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="trending-up-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="trending-up" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="more">
        <NativeTabs.Trigger.Label>More</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'ellipsis.circle', selected: 'ellipsis.circle.fill' }}
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="ellipsis-horizontal-circle-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="ellipsis-horizontal-circle" />,
          }}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
