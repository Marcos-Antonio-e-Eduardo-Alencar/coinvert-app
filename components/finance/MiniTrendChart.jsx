import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

const buildPath = (points, width, height, padding) => {
  if (!points || points.length < 2) return "";

  const values = points.map((point) => Number(point.y)).filter(Number.isFinite);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;

  const coords = points.map((point, index) => {
    const x = padding + (index / Math.max(points.length - 1, 1)) * innerWidth;
    const y = padding + innerHeight - ((Number(point.y) - min) / range) * innerHeight;
    return { x, y };
  });

  return coords.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = coords[index - 1];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, "");
};

export function MiniTrendChart({ points = [], color = "#22C55E", height = 70, width = 132 }) {
  const padding = 8;
  const path = buildPath(points, width, height, padding);
  const last = points[points.length - 1];
  const values = points.map((point) => Number(point.y)).filter(Number.isFinite);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const lastX = width - padding;
  const lastY = last ? padding + (height - padding * 2) - ((Number(last.y) - min) / range) * (height - padding * 2) : height / 2;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <LinearGradient id="trendGlow" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.22" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {path ? (
        <>
          <Path d={`${path} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`} fill="url(#trendGlow)" />
          <Path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={lastX} cy={lastY} r="3.5" fill={color} />
        </>
      ) : null}
    </Svg>
  );
}
