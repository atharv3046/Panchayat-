import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

/** Simple deterministic QR-style pass visual rendered from the 6-digit code. */
export function PassQr({ code, size = 148 }: { code: string; size?: number }) {
  const cells = 11;
  const cellSize = size / cells;

  let seed = 0;
  for (let i = 0; i < code.length; i++) {
    seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
  }

  const rects: { x: number; y: number }[] = [];
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      // Finder squares in 3 corners
      const inTopLeft = row < 3 && col < 3;
      const inTopRight = row < 3 && col >= cells - 3;
      const inBottomLeft = row >= cells - 3 && col < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const isBorder =
          (inTopLeft && (row === 0 || row === 2 || col === 0 || col === 2 || (row === 1 && col === 1))) ||
          (inTopRight && (row === 0 || row === 2 || col === cells - 3 || col === cells - 1 || (row === 1 && col === cells - 2))) ||
          (inBottomLeft && (row === cells - 3 || row === cells - 1 || col === 0 || col === 2 || (row === cells - 2 && col === 1)));
        if (isBorder) rects.push({ x: col, y: row });
        continue;
      }

      const hash = ((seed ^ ((row + 1) * 73856093)) ^ ((col + 1) * 19349663)) >>> 0;
      if (hash % 2 === 0) {
        rects.push({ x: col, y: row });
      }
    }
  }

  return (
    <View style={[styles.wrap, { width: size + 24, height: size + 24 }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {rects.map((r) => (
          <Rect
            key={`${r.x}-${r.y}`}
            x={r.x * cellSize}
            y={r.y * cellSize}
            width={cellSize - 1}
            height={cellSize - 1}
            rx={2}
            fill="#1E293B"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignSelf: 'center',
  },
});
