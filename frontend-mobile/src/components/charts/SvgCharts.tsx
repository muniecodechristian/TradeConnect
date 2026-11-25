import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useAppTheme } from '../../theme/ThemeContext';

/* ======================================================
   1. AREA / LINE CHART (multi-series with touch scrub)
====================================================== */
export interface AreaSeries {
  key: string;
  label: string;
  color: string;
  values: number[];
  fill?: boolean;
  dashed?: boolean;
}

export function AreaLineChart({
  labels,
  series,
  height = 175,
  valuePrefix = '',
  valueSuffix = '',
}: {
  labels: string[];
  series: AreaSeries[];
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(320);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const allValues = series.flatMap((s) => s.values);
  const rawMin = allValues.length ? Math.min(...allValues) : 0;
  const rawMax = allValues.length ? Math.max(...allValues) : 100;
  const pad = Math.max((rawMax - rawMin) * 0.12, 1);
  const minVal = rawMin - pad;
  const maxVal = rawMax + pad;
  const range = Math.max(maxVal - minVal, 1e-6);

  const padLeft = 42;
  const padRight = 10;
  const padTop = 12;
  const padBottom = 24;
  const chartW = Math.max(width - padLeft - padRight, 40);
  const chartH = Math.max(height - padTop - padBottom, 40);
  const count = Math.max(labels.length, 1);

  const getX = (idx: number) =>
    count <= 1 ? padLeft + chartW / 2 : padLeft + (idx / (count - 1)) * chartW;
  const getY = (val: number) => padTop + ((maxVal - val) / range) * chartH;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => count > 1,
        onMoveShouldSetPanResponder: () => count > 1,
        onPanResponderGrant: (evt) => {
          const x = evt.nativeEvent.locationX - padLeft;
          const idx = Math.round((x / chartW) * (count - 1));
          setActiveIndex(Math.min(count - 1, Math.max(0, idx)));
        },
        onPanResponderMove: (evt) => {
          const x = evt.nativeEvent.locationX - padLeft;
          const idx = Math.round((x / chartW) * (count - 1));
          setActiveIndex(Math.min(count - 1, Math.max(0, idx)));
        },
        onPanResponderRelease: () => setActiveIndex(null),
        onPanResponderTerminate: () => setActiveIndex(null),
      }),
    [chartW, count],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const nextW = e.nativeEvent.layout.width;
    if (nextW > 0 && Math.abs(nextW - width) > 2) setWidth(nextW);
  };

  const yTicks = [maxVal, (maxVal + minVal) / 2, minVal];

  return (
    <View onLayout={onLayout} style={styles.container} {...panResponder.panHandlers}>
      {activeIndex !== null && labels[activeIndex] && (
        <View
          style={[
            styles.tooltip,
            { backgroundColor: colors.tooltipBg, borderColor: colors.tooltipBorder },
          ]}
        >
          <Text style={[styles.tooltipDate, { color: colors.textMuted }]}>{labels[activeIndex]}</Text>
          <View style={styles.tooltipRow}>
            {series.map((s) => (
              <Text key={s.key} style={[styles.tooltipVal, { color: s.color }]}>
                {s.label}: {valuePrefix}
                {(s.values[activeIndex] ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                {valueSuffix}
              </Text>
            ))}
          </View>
        </View>
      )}

      <Svg height={height} width={width}>
        <Defs>
          {series.map((s, idx) => (
            <LinearGradient id={`grad-${s.key}-${idx}`} key={s.key} x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
              <Stop offset="100%" stopColor={s.color} stopOpacity={0.0} />
            </LinearGradient>
          ))}
        </Defs>

        {yTicks.map((val, idx) => {
          const y = getY(val);
          return (
            <G key={idx}>
              <Line stroke={colors.chartGrid} strokeDasharray="3 4" x1={padLeft} x2={width - padRight} y1={y} y2={y} />
              <SvgText fill={colors.chartAxis} fontSize={9} textAnchor="end" x={padLeft - 6} y={y + 3}>
                {valuePrefix}
                {Math.round(val)}
                {valueSuffix}
              </SvgText>
            </G>
          );
        })}

        {series.map((s, sIdx) => {
          if (!s.values.length) return null;
          const linePath = s.values
            .map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`)
            .join(' ');
          const areaPath = `${linePath} L ${getX(s.values.length - 1).toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

          return (
            <G key={s.key}>
              {s.fill && <Path d={areaPath} fill={`url(#grad-${s.key}-${sIdx})`} />}
              <Path
                d={linePath}
                fill="none"
                stroke={s.color}
                strokeDasharray={s.dashed ? '4 4' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
              />
            </G>
          );
        })}

        {activeIndex !== null && (
          <G>
            <Line
              stroke={colors.borderStrong}
              strokeDasharray="3 3"
              x1={getX(activeIndex)}
              x2={getX(activeIndex)}
              y1={padTop}
              y2={padTop + chartH}
            />
            {series.map((s) => (
              <Circle
                key={s.key}
                cx={getX(activeIndex)}
                cy={getY(s.values[activeIndex] ?? 0)}
                fill={s.color}
                r={4}
                stroke={colors.surface}
                strokeWidth={1.5}
              />
            ))}
          </G>
        )}

        {labels.length > 0 &&
          [0, Math.floor((labels.length - 1) / 2), labels.length - 1]
            .filter((idx, i, arr) => arr.indexOf(idx) === i)
            .map((idx) => (
              <SvgText
                key={idx}
                fill={colors.chartAxis}
                fontSize={9}
                textAnchor={idx === 0 ? 'start' : idx === labels.length - 1 ? 'end' : 'middle'}
                x={getX(idx)}
                y={height - 6}
              >
                {labels[idx]}
              </SvgText>
            ))}
      </Svg>
    </View>
  );
}

/* ======================================================
   2. BAR CHART
====================================================== */
export function BarChartSvg({
  data,
  height = 140,
  suffix = '%',
}: {
  data: Array<{ label: string; value: number; color: string }>;
  height?: number;
  suffix?: string;
}) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(300);

  const maxVal = Math.max(10, ...data.map((d) => d.value)) * 1.15;
  const padTop = 18;
  const padBottom = 22;
  const chartH = Math.max(height - padTop - padBottom, 40);
  const slotW = width / Math.max(data.length, 1);
  const barW = Math.min(34, Math.max(14, slotW * 0.52));

  return (
    <View
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) setWidth(w);
      }}
    >
      <Svg height={height} width={width}>
        {[0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padTop + chartH * (1 - ratio);
          return <Line key={idx} stroke={colors.chartGrid} strokeDasharray="3 4" x1={4} x2={width - 4} y1={y} y2={y} />;
        })}

        {data.map((item, idx) => {
          const barH = Math.max(3, (item.value / maxVal) * chartH);
          const x = idx * slotW + (slotW - barW) / 2;
          const y = padTop + chartH - barH;
          return (
            <G key={`${item.label}-${idx}`}>
              <Rect fill={item.color} height={barH} rx={5} ry={5} width={barW} x={x} y={y} />
              <SvgText fill={colors.textSoft} fontSize={9} fontWeight="700" textAnchor="middle" x={x + barW / 2} y={y - 5}>
                {item.value}
                {suffix}
              </SvgText>
              <SvgText fill={colors.chartAxis} fontSize={9} textAnchor="middle" x={x + barW / 2} y={height - 6}>
                {item.label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

/* ======================================================
   3. DONUT CHART
====================================================== */
export function DonutChartSvg({
  segments,
  size = 118,
  strokeWidth = 14,
  centerValue,
  centerLabel,
  centerColor,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  size?: number;
  strokeWidth?: number;
  centerValue: string;
  centerLabel?: string;
  centerColor?: string;
}) {
  const { colors } = useAppTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  let cumulative = 0;

  return (
    <View style={[styles.donutWrap, { width: size, height: size }]}>
      <Svg height={size} width={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={colors.surfaceMuted}
          strokeWidth={strokeWidth}
        />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((seg, idx) => {
              const len = (seg.value / total) * circumference;
              const offset = -cumulative;
              cumulative += len;
              return (
                <Circle
                  key={`${seg.label}-${idx}`}
                  cx={size / 2}
                  cy={size / 2}
                  fill="none"
                  origin={`${size / 2}, ${size / 2}`}
                  r={radius}
                  rotation={-90}
                  stroke={seg.color}
                  strokeDasharray={`${Math.max(0, len - 2)} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeWidth={strokeWidth}
                />
              );
            })}
      </Svg>
      <View style={styles.donutCenter}>
        <Text style={[styles.donutVal, { color: centerColor ?? colors.text }]}>{centerValue}</Text>
        {centerLabel ? <Text style={[styles.donutLbl, { color: colors.textMuted }]}>{centerLabel}</Text> : null}
      </View>
    </View>
  );
}

/* ======================================================
   4. MINI CIRCULAR RING (KPI Progress)
====================================================== */
export function CircularRing({
  percent,
  color,
  size = 44,
  strokeWidth = 4.5,
}: {
  percent: number;
  color: string;
  size?: number;
  strokeWidth?: number;
}) {
  const { colors } = useAppTheme();
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = c * (1 - clamped / 100);

  return (
    <Svg height={size} width={size}>
      <Circle cx={size / 2} cy={size / 2} fill="none" r={r} stroke={colors.surfaceMuted} strokeWidth={strokeWidth} />
      <Circle
        cx={size / 2}
        cy={size / 2}
        fill="none"
        origin={`${size / 2}, ${size / 2}`}
        r={r}
        rotation={-90}
        stroke={color}
        strokeDasharray={`${c} ${c}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        strokeWidth={strokeWidth}
      />
    </Svg>
  );
}

/* ======================================================
   5. RADAR CHART (Trader Psychology Profile)
====================================================== */
export function RadarChartSvg({
  axes,
  size = 220,
  color = '#38bdf8',
}: {
  axes: Array<{ subject: string; score: number }>;
  size?: number;
  color?: string;
}) {
  const { colors } = useAppTheme();
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.33;
  const n = Math.max(axes.length, 3);

  const angleAt = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pointAt = (i: number, pct: number) => {
    const a = angleAt(i);
    const r = (pct / 100) * radius;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };

  const dataPoints = axes.map((a, i) => pointAt(i, a.score).join(',')).join(' ');

  return (
    <View style={styles.radarWrap}>
      <Svg height={size} width={size}>
        {[25, 50, 75, 100].map((level) => {
          const pts = Array.from({ length: n }, (_, i) => pointAt(i, level).join(',')).join(' ');
          return <Polygon key={level} fill="none" points={pts} stroke={colors.chartGrid} strokeWidth={1} />;
        })}

        {axes.map((axis, i) => {
          const [px, py] = pointAt(i, 100);
          const [lx, ly] = pointAt(i, 124);
          return (
            <G key={axis.subject}>
              <Line stroke={colors.chartGrid} x1={cx} x2={px} y1={cy} y2={py} />
              <SvgText fill={colors.textMuted} fontSize={10} fontWeight="600" textAnchor="middle" x={lx} y={ly + 3}>
                {axis.subject}
              </SvgText>
            </G>
          );
        })}

        <Polygon fill={color} fillOpacity={0.25} points={dataPoints} stroke={color} strokeWidth={2} />

        {axes.map((axis, i) => {
          const [px, py] = pointAt(i, axis.score);
          return <Circle key={axis.subject} cx={px} cy={py} fill={color} r={3.2} />;
        })}
      </Svg>
    </View>
  );
}

/* ======================================================
   6. CANDLESTICK CHART (Backtest Trading View)
====================================================== */
export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function CandlestickChartSvg({
  candles,
  height = 280,
  showFibonacci = false,
}: {
  candles: CandlePoint[];
  height?: number;
  showFibonacci?: boolean;
}) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(340);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const visible = useMemo(() => candles.slice(-55), [candles]);
  const highs = visible.map((c) => c.high);
  const lows = visible.map((c) => c.low);
  const maxP = highs.length ? Math.max(...highs) : 100;
  const minP = lows.length ? Math.min(...lows) : 0;
  const pRange = Math.max(maxP - minP, 1e-8);
  const maxVol = Math.max(1, ...visible.map((c) => c.volume));

  const padLeft = 8;
  const padRight = 56;
  const padTop = 14;
  const volHeight = 36;
  const chartH = Math.max(height - padTop - volHeight - 14, 80);
  const chartW = Math.max(width - padLeft - padRight, 60);
  const stepW = chartW / Math.max(visible.length, 1);
  const bodyW = Math.max(2.4, Math.min(8, stepW * 0.65));

  const priceToY = (price: number) => padTop + ((maxP - price) / pRange) * chartH;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => visible.length > 0,
        onMoveShouldSetPanResponder: () => visible.length > 0,
        onPanResponderGrant: (evt) => {
          const x = evt.nativeEvent.locationX - padLeft;
          const idx = Math.floor(x / stepW);
          setSelectedIdx(Math.min(visible.length - 1, Math.max(0, idx)));
        },
        onPanResponderMove: (evt) => {
          const x = evt.nativeEvent.locationX - padLeft;
          const idx = Math.floor(x / stepW);
          setSelectedIdx(Math.min(visible.length - 1, Math.max(0, idx)));
        },
        onPanResponderRelease: () => setSelectedIdx(null),
        onPanResponderTerminate: () => setSelectedIdx(null),
      }),
    [stepW, visible.length],
  );

  const activeCandle = selectedIdx !== null ? visible[selectedIdx] : visible[visible.length - 1];
  const fibLevels = [0.236, 0.382, 0.5, 0.618];

  return (
    <View
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) setWidth(w);
      }}
      {...panResponder.panHandlers}
    >
      {activeCandle && (
        <View style={styles.ohlcRow}>
          <Text style={[styles.ohlcItem, { color: colors.textMuted }]}>
            O <Text style={{ color: colors.text }}>{activeCandle.open.toFixed(activeCandle.open > 50 ? 2 : 5)}</Text>
          </Text>
          <Text style={[styles.ohlcItem, { color: colors.textMuted }]}>
            H <Text style={{ color: colors.emerald }}>{activeCandle.high.toFixed(activeCandle.high > 50 ? 2 : 5)}</Text>
          </Text>
          <Text style={[styles.ohlcItem, { color: colors.textMuted }]}>
            L <Text style={{ color: colors.rose }}>{activeCandle.low.toFixed(activeCandle.low > 50 ? 2 : 5)}</Text>
          </Text>
          <Text style={[styles.ohlcItem, { color: colors.textMuted }]}>
            C <Text style={{ color: colors.text }}>{activeCandle.close.toFixed(activeCandle.close > 50 ? 2 : 5)}</Text>
          </Text>
        </View>
      )}

      <Svg height={height} width={width}>
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const price = maxP - pRange * ratio;
          const y = priceToY(price);
          return (
            <G key={idx}>
              <Line stroke={colors.chartGrid} strokeDasharray="3 4" x1={padLeft} x2={width - padRight} y1={y} y2={y} />
              <SvgText fill={colors.chartAxis} fontSize={9} textAnchor="start" x={width - padRight + 5} y={y + 3}>
                {price > 50 ? price.toFixed(1) : price.toFixed(4)}
              </SvgText>
            </G>
          );
        })}

        {showFibonacci &&
          fibLevels.map((lvl) => {
            const p = maxP - pRange * lvl;
            const y = priceToY(p);
            return (
              <G key={lvl}>
                <Line stroke={colors.primary} strokeDasharray="4 3" strokeOpacity={0.7} x1={padLeft} x2={width - padRight} y1={y} y2={y} />
                <SvgText fill={colors.primary} fontSize={8} x={padLeft + 4} y={y - 2}>
                  Fib {(lvl * 100).toFixed(1)}%
                </SvgText>
              </G>
            );
          })}

        {visible.map((c, idx) => {
          const bull = c.close >= c.open;
          const fill = bull ? '#4fd1b5' : '#f05b78';
          const cx = padLeft + idx * stepW + stepW / 2;
          const yHigh = priceToY(c.high);
          const yLow = priceToY(c.low);
          const yOpen = priceToY(c.open);
          const yClose = priceToY(c.close);
          const rectTop = Math.min(yOpen, yClose);
          const rectH = Math.max(1.5, Math.abs(yClose - yOpen));
          const vH = Math.max(1, (c.volume / maxVol) * volHeight);
          const vY = height - vH - 2;

          return (
            <G key={c.time}>
              <Line stroke={fill} strokeWidth={1.1} x1={cx} x2={cx} y1={yHigh} y2={yLow} />
              <Rect fill={fill} height={rectH} rx={0.8} width={bodyW} x={cx - bodyW / 2} y={rectTop} />
              <Rect fill={fill} fillOpacity={0.28} height={vH} width={bodyW} x={cx - bodyW / 2} y={vY} />
            </G>
          );
        })}

        {selectedIdx !== null && visible[selectedIdx] && (
          <G>
            <Line
              stroke={colors.textSubtle}
              strokeDasharray="3 3"
              x1={padLeft + selectedIdx * stepW + stepW / 2}
              x2={padLeft + selectedIdx * stepW + stepW / 2}
              y1={padTop}
              y2={height - 4}
            />
            <Line
              stroke={colors.textSubtle}
              strokeDasharray="3 3"
              x1={padLeft}
              x2={width - padRight}
              y1={priceToY(visible[selectedIdx].close)}
              y2={priceToY(visible[selectedIdx].close)}
            />
          </G>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  tooltip: {
    position: 'absolute',
    top: 4,
    left: 46,
    zIndex: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  tooltipDate: {
    fontSize: 9,
    fontWeight: '600',
  },
  tooltipRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  tooltipVal: {
    fontSize: 10,
    fontWeight: '700',
  },
  donutWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  donutLbl: {
    fontSize: 9,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  radarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ohlcRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  ohlcItem: {
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
