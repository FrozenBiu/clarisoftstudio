import React from 'react';

interface CanvasRulerProps {
  orientation: 'horizontal' | 'vertical';
  maxMm: number;
  zoom: number;
  mmToPx: number;
}

export const CanvasRuler: React.FC<CanvasRulerProps> = ({
  orientation,
  maxMm,
  zoom,
  mmToPx
}) => {
  const isHoriz = orientation === 'horizontal';
  const ticks: React.ReactNode[] = [];

  for (let mm = 0; mm <= maxMm; mm += 1) {
    if (mm % 5 !== 0 && zoom < 1.5) continue;
    const pos = mm * mmToPx * zoom;
    const isMajor = mm % 10 === 0;
    const isMid = mm % 5 === 0;

    if (isHoriz) {
      ticks.push(
        <div key={mm} className="absolute top-0 flex flex-col items-center" style={{ left: `${pos}px` }}>
          <div className={`w-px ${isMajor ? 'h-3.5 bg-slate-800' : isMid ? 'h-2 bg-slate-500' : 'h-1 bg-slate-400'}`} />
          {isMajor && <span className="text-[10px] text-slate-800 font-mono mt-0.5 leading-none select-none">{mm}</span>}
        </div>
      );
    } else {
      ticks.push(
        <div key={mm} className="absolute left-0 flex items-center" style={{ top: `${pos}px` }}>
          <div className={`h-px ${isMajor ? 'w-3.5 bg-slate-800' : isMid ? 'w-2 bg-slate-500' : 'w-1 bg-slate-400'}`} />
          {isMajor && <span className="text-[10px] text-slate-800 font-mono ml-0.5 leading-none select-none">{mm}</span>}
        </div>
      );
    }
  }

  return <>{ticks}</>;
};
