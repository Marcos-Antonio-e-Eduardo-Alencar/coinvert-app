import { Text, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop, Text as SvgText } from "react-native-svg";

export function CoinvertLogo({ size = "compact", C }) {
  const markSize = size === "compact" ? 44 : 64;
  const wordSize = size === "compact" ? 20 : 28;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Svg width={markSize} height={markSize} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id="coinBlue" x1="14" y1="10" x2="36" y2="42">
            <Stop offset="0" stopColor="#42A5FF" />
            <Stop offset="1" stopColor="#005EEB" />
          </LinearGradient>
          <LinearGradient id="coinSilver" x1="29" y1="18" x2="50" y2="48">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#D5DCE7" />
          </LinearGradient>
        </Defs>

        <Path d="M18 48C9 39 8 25 16 16C25 6 41 7 50 17" fill="none" stroke="#005EEB" strokeWidth="5" strokeLinecap="round" />
        <Path d="M50 17L51 7L59 13Z" fill="#005EEB" />
        <Path d="M47 16C56 25 56 39 47 48C38 57 22 56 14 46" fill="none" stroke="#005EEB" strokeWidth="5" strokeLinecap="round" />
        <Path d="M14 46L13 56L5 50Z" fill="#005EEB" />

        <G>
          <Circle cx="38" cy="36" r="15" fill="#CBD5E1" opacity="0.6" />
          <Circle cx="37" cy="34" r="14" fill="url(#coinSilver)" stroke="#C8D0DB" strokeWidth="2" />
          <SvgText x="37" y="41" textAnchor="middle" fontSize="25" fontWeight="900" fill="#1F2937">
            €
          </SvgText>
        </G>

        <G>
          <Circle cx="24" cy="29" r="18" fill="#0B49B8" opacity="0.35" />
          <Circle cx="22" cy="27" r="17" fill="url(#coinBlue)" stroke="#004FC4" strokeWidth="2" />
          <Circle cx="17" cy="20" r="5" fill="#FFFFFF" opacity="0.25" />
          <SvgText x="22" y="36" textAnchor="middle" fontSize="27" fontWeight="900" fill="#FFFFFF">
            $
          </SvgText>
        </G>
      </Svg>

      <Text style={{ color: C?.title ?? "#0F172A", fontSize: wordSize, fontWeight: "900" }}>
        <Text style={{ color: "#0B73FF" }}>C</Text>oinvert
      </Text>
    </View>
  );
}
