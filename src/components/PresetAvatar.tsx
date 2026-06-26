import { POTUS_PRESETS } from "@/lib/eras";

type Props = { presetKey: string; className?: string };

export function PresetAvatar({ presetKey, className }: Props) {
  const preset = POTUS_PRESETS.find((p) => p.key === presetKey);
  const name = preset?.name ?? "";
  const shortName = preset?.shortName ?? presetKey;

  const portrait = renderPortrait(presetKey, name);
  if (portrait) return <div className={className}>{portrait}</div>;

  const initials = name.split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={className}>
      <svg viewBox="0 0 100 100" className="w-full h-full" role="img" aria-label={name}>
        <rect width="100" height="100" rx="6" fill="#1e3a5f" />
        <text x="50" y="58" textAnchor="middle" fontSize="28" fontWeight="700" fill="#f0f0f0" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    </div>
  );
}

function renderPortrait(key: string, _name: string): React.ReactNode | null {
  switch (key) {
    case "trump_17":
    case "trump_24":
      return <TrumpPortrait />;
    case "biden_21":
      return <BidenPortrait />;
    case "obama_09":
      return <ObamaPortrait />;
    case "kanye_20":
      return <KanyePortrait />;
    default:
      return null;
  }
}

const SVG_NS = "http://www.w3.org/2000/svg";

function S(props: React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 100 100" xmlns={SVG_NS} className="w-full h-full" shapeRendering="geometricPrecision" {...props} />;
}

function TrumpPortrait() {
  return (
    <S role="img" aria-label="Donald Trump">
      <rect width="100" height="100" rx="6" fill="#2a4a6b" />
      <rect y="62" width="100" height="38" fill="#1a3a5b" />
      <path d="M50 30 C30 30 22 42 22 56 L22 72 L78 72 L78 56 C78 42 70 30 50 30 Z" fill="#f4d5b8" />
      <path d="M22 56 C22 42 30 30 50 30 C70 30 78 42 78 56 L78 60 C78 46 70 34 50 34 C30 34 22 46 22 60 Z" fill="#e8c5a0" />
      <path d="M28 38 C28 28 38 20 50 20 C62 20 72 28 72 38 L72 44 C72 34 62 28 50 28 C38 28 28 34 28 44 Z" fill="#f0c020" />
      <path d="M26 36 C26 24 36 16 50 16 C64 16 74 24 74 36 L74 42 C74 30 64 24 50 24 C36 24 26 30 26 42 Z" fill="#ffd926" />
      <path d="M30 34 Q50 26 70 34 Q70 24 50 22 Q30 24 30 34 Z" fill="#ffe042" />
      <ellipse cx="40" cy="52" rx="3" ry="2.5" fill="#3a3a3a" />
      <ellipse cx="60" cy="52" rx="3" ry="2.5" fill="#3a3a3a" />
      <path d="M36 48 Q40 45 44 48" stroke="#c0a060" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M56 48 Q60 45 64 48" stroke="#c0a060" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M42 64 Q50 68 58 64" stroke="#b88060" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M44 62 L42 66 M56 62 L58 66" stroke="#d0a080" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M30 58 Q28 62 30 66" stroke="#d0a890" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M70 58 Q72 62 70 66" stroke="#d0a890" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M38 72 L38 100 L62 100 L62 72 Z" fill="#1a2a3a" />
      <path d="M44 72 L44 100 M56 72 L56 100" stroke="#2a3a4a" strokeWidth="0.5" />
      <path d="M42 72 L50 80 L58 72" fill="#c0202a" />
    </S>
  );
}

function BidenPortrait() {
  return (
    <S role="img" aria-label="Joe Biden">
      <rect width="100" height="100" rx="6" fill="#1a3a5a" />
      <rect y="62" width="100" height="38" fill="#0d2840" />
      <path d="M50 32 C32 32 24 44 24 58 L24 72 L76 72 L76 58 C76 44 68 32 50 32 Z" fill="#e0b890" />
      <path d="M24 58 C24 44 32 32 50 32 C68 32 76 44 76 58 L76 62 C76 48 68 36 50 36 C32 36 24 48 24 62 Z" fill="#d0a880" />
      <path d="M28 34 C28 22 38 14 50 14 C62 14 72 22 72 34 L72 40 C72 28 62 22 50 22 C38 22 28 28 28 40 Z" fill="#f0f0f0" />
      <path d="M30 32 C30 20 38 12 50 12 C62 12 70 20 70 32 L70 38 C70 26 62 20 50 20 C38 20 30 26 30 38 Z" fill="#f8f8f8" />
      <path d="M34 30 Q50 22 66 30 Q66 20 50 18 Q34 20 34 30 Z" fill="#ffffff" />
      <ellipse cx="40" cy="52" rx="3" ry="2.5" fill="#3a5a7a" />
      <ellipse cx="60" cy="52" rx="3" ry="2.5" fill="#3a5a7a" />
      <path d="M36 48 Q40 45 44 48" stroke="#6080a0" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M56 48 Q60 45 64 48" stroke="#6080a0" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M42 66 Q50 70 58 66" stroke="#a07050" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M44 64 L42 68 M56 64 L58 68" stroke="#c09070" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M30 58 Q28 62 30 66" stroke="#c0a080" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M70 58 Q72 62 70 66" stroke="#c0a080" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M38 72 L38 100 L62 100 L62 72 Z" fill="#1a2a3a" />
      <path d="M44 72 L44 100 M56 72 L56 100" stroke="#2a3a4a" strokeWidth="0.5" />
      <path d="M42 72 L50 80 L58 72" fill="#c0202a" />
    </S>
  );
}

function ObamaPortrait() {
  return (
    <S role="img" aria-label="Barack Obama">
      <rect width="100" height="100" rx="6" fill="#2a5a3a" />
      <rect y="62" width="100" height="38" fill="#1a4a2a" />
      <path d="M50 32 C32 32 24 44 24 58 L24 72 L76 72 L76 58 C76 44 68 32 50 32 Z" fill="#8a6040" />
      <path d="M24 58 C24 44 32 32 50 32 C68 32 76 44 76 58 L76 62 C76 48 68 36 50 36 C32 36 24 48 24 62 Z" fill="#7a5030" />
      <path d="M28 34 C28 22 38 14 50 14 C62 14 72 22 72 34 L72 40 C72 28 62 22 50 22 C38 22 28 28 28 40 Z" fill="#1a1a1a" />
      <path d="M30 32 C30 20 38 12 50 12 C62 12 70 20 70 32 L70 38 C70 26 62 20 50 20 C38 20 30 26 30 38 Z" fill="#2a2a2a" />
      <path d="M34 30 Q50 22 66 30 Q66 20 50 18 Q34 20 34 30 Z" fill="#3a3a3a" />
      <ellipse cx="40" cy="52" rx="3" ry="2.5" fill="#2a2a2a" />
      <ellipse cx="60" cy="52" rx="3" ry="2.5" fill="#2a2a2a" />
      <path d="M36 48 Q40 45 44 48" stroke="#5a3a20" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M56 48 Q60 45 64 48" stroke="#5a3a20" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M42 66 Q50 70 58 66" stroke="#5a3a20" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M44 64 L42 68 M56 64 L58 68" stroke="#6a4a30" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M30 58 Q28 62 30 66" stroke="#6a4a30" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M70 58 Q72 62 70 66" stroke="#6a4a30" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M38 72 L38 100 L62 100 L62 72 Z" fill="#1a2a3a" />
      <path d="M44 72 L44 100 M56 72 L56 100" stroke="#2a3a4a" strokeWidth="0.5" />
      <path d="M42 72 L50 80 L58 72" fill="#c0202a" />
    </S>
  );
}

function KanyePortrait() {
  return (
    <S role="img" aria-label="Kanye West">
      <rect width="100" height="100" rx="6" fill="#3a2a4a" />
      <rect y="62" width="100" height="38" fill="#2a1a3a" />
      <path d="M50 32 C32 32 24 44 24 58 L24 72 L76 72 L76 58 C76 44 68 32 50 32 Z" fill="#6a4030" />
      <path d="M24 58 C24 44 32 32 50 32 C68 32 76 44 76 58 L76 62 C76 48 68 36 50 36 C32 36 24 48 24 62 Z" fill="#5a3020" />
      <path d="M26 32 C26 18 36 10 50 10 C64 10 74 18 74 32 L74 42 C74 28 64 20 50 20 C36 20 26 28 26 42 Z" fill="#1a1a1a" />
      <path d="M28 30 C28 16 38 8 50 8 C62 8 72 16 72 30 L72 40 C72 26 62 18 50 18 C38 18 28 26 28 40 Z" fill="#0a0a0a" />
      <path d="M30 28 Q50 18 70 28 Q70 14 50 12 Q30 14 30 28 Z" fill="#2a2a2a" />
      <ellipse cx="40" cy="52" rx="3" ry="2.5" fill="#1a1a1a" />
      <ellipse cx="60" cy="52" rx="3" ry="2.5" fill="#1a1a1a" />
      <path d="M36 48 Q40 45 44 48" stroke="#4a2a1a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M56 48 Q60 45 64 48" stroke="#4a2a1a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M42 66 Q50 70 58 66" stroke="#4a2a1a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M44 64 L42 68 M56 64 L58 68" stroke="#5a3a2a" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M30 58 Q28 62 30 66" stroke="#5a3a2a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M70 58 Q72 62 70 66" stroke="#5a3a2a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M38 72 L38 100 L62 100 L62 72 Z" fill="#1a1a2a" />
      <path d="M44 72 L44 100 M56 72 L56 100" stroke="#2a2a3a" strokeWidth="0.5" />
      <path d="M42 72 L50 80 L58 72" fill="#c0202a" />
    </S>
  );
}
