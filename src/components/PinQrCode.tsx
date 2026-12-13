import React, { useMemo } from 'react';

interface PinQrCodeProps {
  pin: string;
  size?: number;
}

const GRID_SIZE = 21;

function isFinderZone(r: number, c: number): boolean {
  const inTopLeft = r < 8 && c < 8;
  const inTopRight = r < 8 && c >= GRID_SIZE - 8;
  const inBottomLeft = r >= GRID_SIZE - 8 && c < 8;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isFinderFilled(r: number, c: number): boolean {
  const checkBox = (row: number, col: number) => {
    if (row === 7 || col === 7) return false;
    if (row === 0 || row === 6 || col === 0 || col === 6) return true;
    if (row >= 2 && row <= 4 && col >= 2 && col <= 4) return true;
    return false;
  };
  if (r < 8 && c < 8) return checkBox(r, c);
  if (r < 8 && c >= GRID_SIZE - 8) return checkBox(r, GRID_SIZE - 1 - c);
  if (r >= GRID_SIZE - 8 && c < 8) return checkBox(GRID_SIZE - 1 - r, c);
  return false;
}

export const PinQrCode: React.FC<PinQrCodeProps> = ({ pin, size = 156 }) => {
  const { cells, bars } = useMemo(() => {
    const cleanPin = (pin || '00000000').toUpperCase();
    const matrix: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
      Array(GRID_SIZE).fill(false)
    );

    let seed = 0x811c9dc5;
    for (let i = 0; i < cleanPin.length; i += 1) {
      seed ^= cleanPin.charCodeAt(i);
      seed = Math.imul(seed, 0x01000193) >>> 0;
    }

    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (isFinderZone(r, c)) {
          matrix[r][c] = isFinderFilled(r, c);
        } else if (r === 6 || c === 6) {
          matrix[r][c] = (r + c) % 2 === 0;
        } else {
          seed = (Math.imul(seed, 1664525) + 1013904223 + r * 31 + c * 17) >>> 0;
          matrix[r][c] = ((seed >>> 24) & 1) === 1;
        }
      }
    }

    // Generate 1D PIN barcode widths deterministically
    const barList: { x: number; w: number }[] = [];
    let cursor = 4;
    for (let i = 0; i < cleanPin.length; i += 1) {
      const code = cleanPin.charCodeAt(i);
      const w1 = (code % 3) + 1.5;
      const g1 = ((code >> 2) % 2) + 1.5;
      const w2 = ((code >> 4) % 3) + 1.2;
      const g2 = ((code >> 1) % 2) + 2;
      barList.push({ x: cursor, w: w1 });
      cursor += w1 + g1;
      barList.push({ x: cursor, w: w2 });
      cursor += w2 + g2;
    }

    return { cells: matrix, bars: barList };
  }, [pin]);

  return (
    <div className="inline-flex flex-col items-center gap-2.5 bg-[#0A0B0D] border-2 border-[#F97316] rounded-xl p-3.5 shadow-lg">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${GRID_SIZE + 2} ${GRID_SIZE + 2}`}
        role="img"
        aria-label={`Kode QR PIN ${pin}`}
        className="rounded-lg bg-[#141518]"
      >
        <rect x="0" y="0" width={GRID_SIZE + 2} height={GRID_SIZE + 2} rx="1.5" fill="#141518" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c + 1}
                y={r + 1}
                width="0.92"
                height="0.92"
                rx="0.18"
                fill={isFinderZone(r, c) ? '#F97316' : '#F4F4F5'}
              />
            ) : null
          )
        )}
        {/* Center Mini Lemon Mark */}
        <rect x="8.5" y="8.5" width="6" height="6" rx="1.2" fill="#0A0B0D" stroke="#F97316" strokeWidth="0.45" />
        <ellipse cx="11.5" cy="11.7" rx="1.8" ry="1.35" transform="rotate(-18 11.5 11.7)" fill="#F97316" />
        <path d="M11.6 10.2C12 9.4 12.8 9.2 13.3 9.5C12.9 10.1 12.2 10.4 11.6 10.2Z" fill="#FED7AA" />
      </svg>

      {/* Classic 1D BlackBerry Barcode Strip */}
      <div className="w-full flex flex-col items-center gap-1 pt-1 border-t border-zinc-800">
        <svg
          viewBox="0 0 112 20"
          className="w-full h-5"
          aria-hidden="true"
        >
          {bars.map((b, idx) => (
            <rect
              key={idx}
              x={b.x}
              y="2"
              width={b.w}
              height="16"
              fill={idx % 3 === 0 ? '#F97316' : '#E4E4E7'}
            />
          ))}
        </svg>
        <span className="text-xs font-mono font-bold tracking-[0.2em] text-[#FB923C] tabular-nums">
          PIN:{pin}
        </span>
      </div>
    </div>
  );
};
