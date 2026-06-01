import { View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Line, Path, Stop, Text as SvgText } from "react-native-svg";

const chartPath = (points, width, height, padding) => {
  if (!points || points.length < 2) return { path: "", coords: [], min: 0, max: 0 };

  const values = points.map((point) => Number(point.y)).filter(Number.isFinite);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const coords = points.map((point, index) => ({
    label: point.x,
    value: Number(point.y),
    x: padding.left + (index / Math.max(points.length - 1, 1)) * innerWidth,
    y: padding.top + innerHeight - ((Number(point.y) - min) / range) * innerHeight,
  }));

  const path = coords.reduce((current, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = coords[index - 1];
    const controlX = (previous.x + point.x) / 2;
    return `${current} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, "");

  return { path, coords, min, max };
};

export function LineChart({ points = [], color = "#22C55E", muted = "#94A3B8", grid = "rgba(148,163,184,0.18)", height = 240 }) {
  const width = 340;
  const padding = { top: 18, right: 18, bottom: 34, left: 54 };
  const { path, coords, min, max } = chartPath(points, width, height, padding);
  const last = coords[coords.length - 1];
  const first = coords[0];

  if (!path) return <View style={{ height }} />;

  const areaPath = `${path} L ${width - padding.right} ${height - padding.bottom} L ${padding.left} ${height - padding.bottom} Z`;
  const mid = (min + max) / 2;

  return (
    <View style={{ width: "100%", alignItems: "center" }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.24" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {[0, 0.5, 1].map((step) => {
          const y = padding.top + step * (height - padding.top - padding.bottom);
          const labelValue = step === 0 ? max : step === 0.5 ? mid : min;
          return (
            <G key={String(step)}>
              <Line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke={grid} strokeWidth="1" />
              <SvgText x={padding.left - 8} y={y + 4} fill={muted} fontSize="10" textAnchor="end">
                {Number(labelValue).toFixed(4)}
              </SvgText>
            </G>
          );
        })}

        <Path d={areaPath} fill="url(#lineFill)" />
        <Path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {first && <Circle cx={first.x} cy={first.y} r="3" fill={color} opacity="0.72" />}
        {last && <Circle cx={last.x} cy={last.y} r="4" fill={color} />}

        {coords.length > 1 ? (
          <>
            <SvgText x={padding.left} y={height - 10} fill={muted} fontSize="10" textAnchor="middle">
              {coords[0].label}
            </SvgText>
            <SvgText x={width - padding.right} y={height - 10} fill={muted} fontSize="10" textAnchor="middle">
              {coords[coords.length - 1].label}
            </SvgText>
          </>
        ) : null}
      </Svg>
    </View>
  );
}
