import type { VehicleType } from "@/lib/types";

const Wheel = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g><circle cx={x} cy={y} r={r} fill="#031929" /><circle cx={x} cy={y} r={r * 0.58} fill="#E7EDF3" /><circle cx={x} cy={y} r={r * 0.2} fill="#03233A" /></g>
);
const Ground = ({ w }: { w: number }) => <ellipse cx="120" cy="121" rx={w} ry="4" fill="#03233A" opacity=".12" />;

/** Our own drawing for each vehicle type. It stands for the type, not the exact model. */
export function VehicleArt({ type, className }: { type: VehicleType; className?: string }) {
  return (
    <svg viewBox="0 0 240 130" className={className} aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round">
      {type === "SCOOTER" ? <>
        <Ground w={78} />
        <path d="M168 34 L186 92" stroke="#4A5663" strokeWidth="6" />
        <Wheel x={66} y={100} r={20} /><Wheel x={186} y={100} r={20} />
        <path d="M38 78 C40 58 56 52 76 52 H112 C120 52 122 60 122 68 L124 90 H150 L160 40 C162 32 174 32 177 40 L190 78 C176 78 166 88 164 102 H92 C90 84 78 76 64 76 C52 76 44 82 38 78Z" fill="#FC7515" />
        <path d="M52 52 C52 42 60 40 72 40 H110 C118 40 122 44 122 52Z" fill="#03233A" />
        <path d="M172 78 C188 72 206 80 208 94 C200 84 184 82 172 88Z" fill="#E9660A" />
        <path d="M150 24 L172 32" stroke="#03233A" strokeWidth="6" /><circle cx="176" cy="42" r="6" fill="#FFF" />
        <path d="M150 24 l-4 -9" stroke="#03233A" strokeWidth="3" /><circle cx="145" cy="12" r="5" fill="#03233A" />
      </> : type === "MOTORBIKE" ? <>
        <Ground w={92} />
        <Wheel x={58} y={92} r={27} /><Wheel x={186} y={92} r={27} />
        <path d="M58 92 L96 62 M158 40 L186 92 M98 62 L118 98 H146 L160 58" stroke="#03233A" strokeWidth="7" />
        <path d="M100 66 H148 L142 98 H112Z" fill="#4A5663" /><path d="M106 76 H140 M108 85 H138" stroke="#E7EDF3" strokeWidth="3" />
        <path d="M104 60 C106 42 122 36 146 40 C156 42 162 50 160 58 C142 64 122 64 104 60Z" fill="#FC7515" />
        <path d="M44 56 C54 48 80 48 106 54 V62 C84 62 62 64 48 62Z" fill="#03233A" />
        <path d="M112 100 L70 104 H36" stroke="#4A5663" strokeWidth="6" />
        <path d="M28 82 C34 64 56 58 76 66" stroke="#FC7515" strokeWidth="6" /><path d="M164 66 C184 56 206 66 212 80" stroke="#FC7515" strokeWidth="6" />
        <path d="M158 40 L138 24" stroke="#03233A" strokeWidth="5" /><circle cx="168" cy="46" r="8" fill="#F5A623" stroke="#03233A" strokeWidth="3" />
      </> : <>
        <Ground w={104} />
        <path d={type === "CAR" ? "M14 92 C12 74 22 66 46 64 L72 38 C78 32 86 30 96 30 H142 C152 30 160 33 166 40 L188 63 C212 66 226 74 226 90 C226 98 222 102 214 102 H26 C18 102 14 99 14 92Z"
          : "M12 90 V54 C12 38 22 28 40 28 H140 C152 28 160 32 168 40 L190 60 C214 64 228 72 228 90 C228 98 224 102 216 102 H24 C16 102 12 98 12 90Z"} fill={type === "CAR" ? "#FC7515" : "#03233A"} />
        <path d={type === "CAR" ? "M62 62 L80 43 C83 40 87 39 92 39 H110 V62Z M118 39 H140 C147 39 152 41 156 45 L172 62 H118Z" : "M26 60 V48 C26 41 31 38 38 38 H62 V60Z M70 38 H112 V60 H70Z M120 38 H138 C146 38 152 40 157 45 L172 60 H120Z"} fill="#D5ECF6" />
        <path d="M114 68 V96" stroke="#FFF" strokeWidth="1.5" opacity=".5" /><path d="M122 74 H134" stroke="#FFF" strokeWidth="3" opacity=".8" />
        <path d="M214 76 h9" stroke="#F5A623" strokeWidth="6" /><path d="M16 78 h7" stroke="#C2453B" strokeWidth="6" />
        <Wheel x={62} y={100} r={19} /><Wheel x={180} y={100} r={19} />
      </>}
    </svg>
  );
}
