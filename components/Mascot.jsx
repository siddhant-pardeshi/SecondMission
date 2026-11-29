"use client";

/* MISSION GUIDE MASCOT — original friendly soldier-bot, inline SVG + CSS only.
   Emotion contract (one per user move; each is a complete, deliberate face):
     idle · welcome (salute) · happy · excited · thinking · proud ·
     surprised (FIXED: full wide eyes — was rendering eyeless) · concerned ·
     encouraging · celebrating · sleepy · love · curious ·
     listening · helping (points) · confused · alert · apology
   Historical chat messages keep the emotion they were created with — the
   caller stores it on the message; this component never re-derives it. */

const EMOTION_CAPTIONS = {
  idle: "Standing by — happy to help.",
  welcome: "Hello! Ready for the mission?",
  happy: "Mission ready!",
  excited: "Ooh — let's do this!",
  thinking: "Thinking it through…",
  proud: "Outstanding work. 🎖",
  surprised: "Whoa — sensitive details spotted!",
  concerned: "Comms glitch — we'll route around it.",
  encouraging: "Offline brain online — still got you.",
  celebrating: "Mission accomplished! 🎉",
  sleepy: "Zzz… tap me when you're back.",
  love: "Aww — semper fi, friend. 💛",
  curious: "Wheee~ plotting new coordinates!",
  listening: "I'm listening — go ahead.",
  helping: "Over here — let me show you.",
  confused: "Hmm — let's try that another way.",
  alert: "Heads up — this one matters.",
  apology: "Sorry about that — my mistake.",
};

export function captionFor(emotion) {
  return EMOTION_CAPTIONS[emotion] || EMOTION_CAPTIONS.idle;
}

function Eyes({ emotion }) {
  if (emotion === "sleepy") {
    return (
      <g stroke="#e8eefc" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M26 42 H34" />
        <path d="M46 42 H54" />
      </g>
    );
  }
  if (emotion === "welcome" || emotion === "apology") {
    // happy arcs (welcome) / sad closed arcs (apology)
    const up = emotion === "welcome";
    return (
      <g stroke="#e8eefc" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d={up ? "M25 44 Q30 37 35 44" : "M25 43 Q30 48 35 43"} />
        <path d={up ? "M45 44 Q50 37 55 44" : "M45 43 Q50 48 55 43"} />
      </g>
    );
  }
  if (emotion === "confused") {
    return (
      <g>
        <circle cx="30" cy="42" r="5.5" fill="#e8eefc" />
        <circle cx="51" cy="44" r="3.4" fill="#e8eefc" />
      </g>
    );
  }
  if (emotion === "surprised") {
    // deliberately complete face: wide eyes + small pupils (was missing eyes)
    return (
      <g>
        <circle cx="30" cy="42" r="6.5" fill="#e8eefc" />
        <circle cx="50" cy="42" r="6.5" fill="#e8eefc" />
        <circle cx="30" cy="42" r="2.4" fill="#0b1324" />
        <circle cx="50" cy="42" r="2.4" fill="#0b1324" />
      </g>
    );
  }
  if (emotion === "listening") {
    return (
      <g>
        <circle cx="30" cy="42" r="4.5" fill="#e8eefc" />
        <circle cx="50" cy="42" r="4.5" fill="#e8eefc" />
        <circle cx="30" cy="42" r="1.8" fill="#0b1324" />
        <circle cx="50" cy="42" r="1.8" fill="#0b1324" />
      </g>
    );
  }
  return (
    <g>
      <circle cx="30" cy="42" r="4.5" fill="#e8eefc" />
      <circle cx="50" cy="42" r="4.5" fill="#e8eefc" />
    </g>
  );
}

function Mouth({ emotion }) {
  switch (emotion) {
    case "happy":
      return <path className="mouth" d="M30 50 Q40 63 50 50 Z" fill="#e8eefc" />;
    case "excited":
    case "celebrating":
      return <path className="mouth" d="M29 49 Q40 66 51 49 Z" fill="#e8eefc" />;
    case "welcome":
      return <path className="mouth" d="M31 51 Q40 61 49 51 Z" fill="#e8eefc" />;
    case "thinking":
      return <path className="mouth" d="M32 53 H48" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "proud":
      return <path className="mouth" d="M30 54 Q42 61 50 49" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "surprised":
      return <circle className="mouth" cx="40" cy="54" r="4.5" stroke="#e8eefc" strokeWidth="2.4" fill="none" />;
    case "concerned":
      return <path className="mouth" d="M29 59 Q40 50 51 59" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "encouraging":
      return <path className="mouth" d="M31 52 Q40 60 49 51" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "listening":
      return <ellipse cx="40" cy="55" rx="3.4" ry="4" fill="#e8eefc" />;
    case "helping":
      return <path className="mouth" d="M31 52 Q40 59 49 52" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "confused":
      return <path className="mouth" d="M32 56 q4 -3 8 0 q4 3 8 0" stroke="#e8eefc" strokeWidth="2.2" fill="none" strokeLinecap="round" />;
    case "alert":
      return <path className="mouth" d="M33 55 H47" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "apology":
      return <path className="mouth" d="M32 58 Q40 52 48 58" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "sleepy":
      return <circle className="mouth" cx="40" cy="55" r="3" fill="#e8eefc" />;
    case "curious":
      return <path className="mouth" d="M32 55 Q40 51 48 55" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    case "love":
      return <path className="mouth" d="M32 55 Q40 61 48 55" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
    default:
      return <path className="mouth" d="M32 52 Q40 58 48 52" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />;
  }
}

export default function Mascot({ emotion = "idle", size = 64 }) {
  const tilt = emotion === "confused" ? "rotate(-7 40 52)" : emotion === "apology" ? "rotate(6 40 52)" : undefined;
  return (
    <svg
      className={"mascot emo-" + emotion}
      width={size}
      height={size}
      viewBox="0 0 80 80"
      role="img"
      aria-label={"Mission Guide is " + emotion}
    >
      {/* beret */}
      <path d="M12 24 Q40 6 68 24 L68 30 Q40 16 12 30 Z" fill="#3a5a40" />
      <circle cx="58" cy="21" r="3.2" fill="#f5a623" />
      {/* face screen (tilts for confused/apology) */}
      <g transform={tilt}>
        <rect x="10" y="28" width="60" height="42" rx="16" fill="#0b1324" stroke="#26365a" strokeWidth="2" />
        <rect x="5" y="40" width="5" height="14" rx="2.5" fill="#16223a" />
        <rect x="70" y="40" width="5" height="14" rx="2.5" fill="#16223a" />
        <g className="eyes-blink">
          <Eyes emotion={emotion} />
        </g>
        <Mouth emotion={emotion} />
      </g>

      {/* brows */}
      {emotion === "proud" && (
        <g stroke="#f5a623" strokeWidth="2.2" strokeLinecap="round">
          <path d="M25 33 L34 31" />
          <path d="M46 31 L55 33" />
        </g>
      )}
      {emotion === "concerned" && (
        <g stroke="#7f9cc9" strokeWidth="2.2" strokeLinecap="round">
          <path d="M25 34 L34 37" />
          <path d="M46 37 L55 34" />
        </g>
      )}
      {emotion === "alert" && (
        <g stroke="#ffc35c" strokeWidth="2.4" strokeLinecap="round">
          <path d="M25 32 H35" />
          <path d="M45 32 H55" />
        </g>
      )}

      {/* arms: salute (welcome) / point (helping) — subtle, cartoon-safe */}
      {emotion === "welcome" && (
        <g stroke="#26365a" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M14 46 L6 56" />
          <path d="M66 46 L76 34" />
        </g>
      )}
      {emotion === "helping" && (
        <g stroke="#26365a" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M14 48 L6 58" />
          <path d="M66 48 L78 44" />
        </g>
      )}
      {(emotion === "welcome" || emotion === "helping") && <circle cx={emotion === "welcome" ? 77 : 79} cy={emotion === "welcome" ? 33 : 44} r="3.4" fill="#ffc35c" />}

      {/* extras */}
      {(emotion === "excited" || emotion === "celebrating") && (
        <g className="sparkles" fill="#ffc35c">
          <text x="2" y="30" fontSize="11">✦</text>
          <text x="66" y="26" fontSize="13">✦</text>
          <text x="70" y="52" fontSize="9">✦</text>
        </g>
      )}
      {emotion === "celebrating" && (
        <g className="confetti">
          <text x="0" y="14" fontSize="12">🎉</text>
          <text x="66" y="10" fontSize="12">🎊</text>
        </g>
      )}
      {emotion === "thinking" && (
        <g className="threedots" fill="#93a3c4">
          <circle cx="34" cy="20" r="2.2" />
          <circle cx="41" cy="17" r="2.2" />
          <circle cx="48" cy="14" r="2.2" />
        </g>
      )}
      {emotion === "sleepy" && (
        <g className="zzz" fill="#93a3c4" fontFamily="monospace" fontWeight="700">
          <text x="62" y="22" fontSize="10">z</text>
          <text x="68" y="14" fontSize="12">Z</text>
        </g>
      )}
      {emotion === "love" && (
        <g className="hearts-float">
          <text x="64" y="24" fontSize="11">💛</text>
        </g>
      )}
      {emotion === "surprised" && (
        <g className="shieldpop">
          <text x="62" y="14" fontSize="13">🛡</text>
        </g>
      )}
      {emotion === "alert" && (
        <g className="shieldpop">
          <text x="62" y="14" fontSize="13">⚠️</text>
        </g>
      )}
      {emotion === "concerned" && (
        <g className="sweat">
          <path d="M64 26 q3 5 0 8 q-3 -3 0 -8" fill="#5b8cff" />
        </g>
      )}
      {emotion === "apology" && (
        <g className="sweat">
          <path d="M16 24 q3 5 0 8 q-3 -3 0 -8" fill="#7f9cc9" />
        </g>
      )}
      {emotion === "curious" && (
        <text className="qmark" x="66" y="20" fontSize="14" fill="#ffc35c" fontWeight="700">?</text>
      )}
      {emotion === "listening" && (
        <g className="waves" stroke="#35d07f" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M8 34 q-5 8 0 16" opacity="0.8" />
          <path d="M3 30 q-8 12 0 24" opacity="0.45" />
        </g>
      )}
      {emotion === "helping" && (
        <text x="72" y="38" fontSize="11" fill="#ffc35c" fontWeight="700">→</text>
      )}
    </svg>
  );
}
