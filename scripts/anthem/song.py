"""SecondMission anthem — the composition, as data.

Single source of truth for the audio renderer (Python) and, through the
generated `public/anthem/cues.json` (mirrored into `lib/anthemCues.js`), for the
video scene engine, the captions and the in-app player.

Melody and chords are written in D major for readability and performed a
TRANSPOSE semitones higher so the hook sits inside the lead voice's range.
Every lyric line is a list of sung syllables: `syl` hyphenates syllables inside
a word and separates words with spaces; `notes` and `durs` line up one-to-one
with the syllables (durations are in beats, back to back from the line start).

Responsible-design rules the lyric follows: no combat, no units, no sensitive
details, no job promises, no medical advice; the veteran stays in control.
"""

BPM = 124
BEAT = 60.0 / BPM          # 0.4839 s
BAR_BEATS = 4
BARS = 30                  # 30 bars at 124 BPM = 58.06 s
DURATION = BARS * BAR_BEATS * BEAT
TRANSPOSE = 5              # D major on paper -> G major in the room

TITLE = "SecondMission — Skills to Careers (The Anthem)"
CREATOR = "Siddhant Pardeshi"

# Bar -> chord (written key). A bar may hold two chords, two beats each.
CHORDS = {
    1: "D", 2: "A",
    3: "Bm", 4: "G",
    5: "D", 6: "A", 7: "Bm",
    8: "Em", 9: "F#m", 10: "G/A",
    11: "D", 12: "A", 13: "Bm", 14: "G",
    15: "D", 16: "A", 17: "Bm", 18: "G",
    19: "Bm", 20: "G", 21: "D", 22: "A",
    23: "G", 24: "D", 25: "Bm", 26: "Am", 27: "A",
    28: "D", 29: "G/A", 30: "D",
}

# Section map (1-indexed bars, inclusive) — drives arrangement and visuals.
SECTIONS = [
    ("hook", 1, 2, "SecondMission! Siddhant Pardeshi"),
    ("service", 3, 4, "Service skills deserve civilian words"),
    ("guard", 5, 7, "Privacy Guard protects the story first"),
    ("voice", 8, 10, "English, Hindi, Marathi — JARVIS listens"),
    ("chorus", 11, 14, "Skills to careers"),
    ("passport", 15, 18, "Passport, Trace, Compass, evidence"),
    ("warroom", 19, 22, "War Room, 30/60/90, Human Handoff"),
    ("control", 23, 27, "Mission Control, BYOK, you stay in control"),
    ("finale", 28, 30, "This one's for you"),
]

_NAMES = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def midi(name: str) -> int:
    """Scientific pitch name ('C4' = middle C = 60) -> MIDI number."""
    return 12 * (int(name[-1]) + 1) + _NAMES[name[:-1]]


def L(id, bar, beat, kind, syl, notes, durs, cap=None, text=None):
    """A sung line. kind: call | lead | response | anthem."""
    return dict(id=id, bar=bar, beat=beat, kind=kind, syl=syl, notes=notes.split(),
                durs=[float(x) for x in durs.split()], cap=cap, text=text, spoken=False)


def S(id, bar, beat, kind, text, cap=None):
    """A spoken line at natural pitch. kind: tag | hi | mr."""
    return dict(id=id, bar=bar, beat=beat, kind=kind, text=text, cap=cap, spoken=True)


LINES = [
    # ---- bars 1-2 · the hook, call-and-response + creator tag ---------------
    L("h1", 1, 0.0, "call", "Se-cond Mis-sion", "A3 A3 D4 D4", "0.5 0.25 1.0 0.25", "SecondMission!"),
    L("h3", 1, 2.0, "response", "Skills to ca-reers", "D4 B3 G3 A3", "0.5 0.25 0.25 1.0", "Skills to careers!"),
    S("tag", 2, 0.25, "tag", "Siddhant Pardeshi.", "Siddhant Pardeshi"),
    L("h2", 2, 0.0, "response", "Se-cond Mis-sion", "A3 A3 D4 D4", "0.5 0.25 1.0 0.25", "SecondMission!"),
    L("h4", 2, 2.0, "response", "Skills to ca-reers", "D4 B3 G3 A3", "0.5 0.25 0.25 1.0", "Skills to careers!"),
    # ---- bars 3-4 · service skills deserve civilian words -------------------
    L("v1", 3, 0.0, "lead", "You led, you trained, you kept the pace",
      "F#3 F#3 A3 F#3 F#3 F#3 E3 F#3", "0.5 0.5 0.5 0.5 0.5 0.25 0.25 1.0",
      "You led, you trained, you kept the pace"),
    L("v2", 4, 0.0, "lead", "but the ci-vil-ian world can't tell",
      "G3 G3 B3 B3 A3 G3 E3 F#3", "0.5 0.5 0.5 0.25 0.25 0.5 0.5 1.0",
      "but the civilian world can't tell"),
    # ---- bars 5-7 · Privacy Guard ------------------------------------------
    L("g1", 5, 0.0, "lead", "Pri-va-cy Guard: your sto-ry's screened",
      "A3 A3 A3 D4 A3 B3 A3 F#3", "0.5 0.25 0.25 0.75 0.5 0.5 0.5 0.75",
      "Privacy Guard — your story's screened", "Privacy Guard. Your story's screened."),
    L("g2", 6, 0.0, "lead", "sen-si-tive parts get re-dac-ted first",
      "A3 A3 C#4 A3 G3 A3 B3 A3 G3", "0.5 0.25 0.25 0.5 0.5 0.5 0.25 0.25 1.0",
      "sensitive parts get redacted first"),
    L("g3", 7, 0.0, "lead", "screened on your de-vice, safe to trans-late",
      "F#3 F#3 F#3 A3 F#3 D4 B3 A3 F#3", "0.5 0.25 0.25 0.5 0.5 0.5 0.25 0.25 1.0",
      "screened on your device — safe to translate"),
    # ---- bars 8-10 · three languages, JARVIS listening ----------------------
    L("p1", 8, 0.0, "lead", "Jar-vis speaks Eng-lish, Hin-di, Ma-ra-thi",
      "G3 G3 G3 B3 B3 G3 A3 B3 A3 G3", "0.5 0.25 0.25 0.5 0.5 0.5 0.25 0.5 0.25 0.5",
      "JARVIS speaks English, Hindi, Marathi", "Jarvis speaks English, Hindi, Marathi."),
    S("hi", 9, 0.0, "hi", "मैं सुन रही हूँ।", "मैं सुन रही हूँ — I'm listening (Hindi)"),
    S("mr", 10, 0.0, "mr", "मी ऐकत आहे।", "मी ऐकत आहे — I'm listening (Marathi)"),
    L("p2", 10, 2.5, "lead", "just say the word", "C#4 D4 C#4 A3", "0.25 0.25 0.25 0.75", "just say the word"),
    # ---- bars 11-14 · chorus ------------------------------------------------
    L("c1", 11, 0.0, "call", "Se-cond Mis-sion", "A3 A3 D4 D4", "0.5 0.25 1.0 0.25", "SecondMission!"),
    L("c2", 11, 2.0, "response", "Skills to ca-reers", "D4 B3 G3 A3", "0.5 0.25 0.25 1.0", "Skills to careers!"),
    L("c3", 12, 0.0, "lead", "your ser-vice sto-ry, in ci-vil-ian words",
      "A3 A3 C#4 A3 A3 A3 B3 A3 G3 A3", "0.25 0.25 0.5 0.25 0.25 0.5 0.25 0.25 0.25 1.0",
      "your service story, in civilian words"),
    L("c4", 13, 0.0, "call", "Se-cond Mis-sion", "A3 A3 D4 D4", "0.5 0.25 1.0 0.25", "SecondMission!"),
    L("c5", 13, 2.0, "response", "Skills to ca-reers", "D4 B3 G3 A3", "0.5 0.25 0.25 1.0", "Skills to careers!"),
    L("c6", 14, 0.0, "anthem", "Sid-dhant Par-desh-i built this for you",
      "G3 G3 B3 B3 A3 G3 E3 G3 A3", "0.5 0.5 0.5 0.25 0.25 0.5 0.25 0.25 1.0",
      "Siddhant Pardeshi built this for you"),
    # ---- bars 15-18 · Passport, Trace, Compass, evidence --------------------
    L("r1", 15, 0.0, "lead", "Skill Pass-port: all your strengths, one page",
      "A3 A3 D4 D4 D4 C#4 D4 D4", "0.5 0.25 1.0 0.25 0.25 0.5 0.25 1.0",
      "Skill Passport — all your strengths, one page", "Skill Passport. All your strengths, one page."),
    L("r2", 16, 0.0, "lead", "Trans-la-tion Trace: see how it's made",
      "A3 A3 A3 C#4 C#4 B3 A3 A3", "0.25 0.25 0.25 0.75 0.5 0.5 0.25 1.25",
      "Translation Trace — see how it's made", "Translation Trace. See how it's made."),
    L("r3", 17, 0.0, "lead", "Read-i-ness Com-pass: your next move, ex-plained",
      "F#3 F#3 F#3 B3 F#3 F#3 A3 F#3 F#3 F#3", "0.25 0.25 0.25 0.75 0.25 0.5 0.5 0.25 0.25 0.75",
      "Readiness Compass — your next move, explained", "Readiness Compass. Your next move, explained."),
    L("r4", 18, 0.0, "lead", "re-cruit-er-read-y bul-lets: real proof",
      "G3 G3 G3 B3 G3 G3 A3 B3 G3", "0.25 0.25 0.25 0.5 0.5 0.5 0.5 0.5 0.75",
      "recruiter-ready bullets — real proof", "Recruiter-ready bullets. Real proof."),
    # ---- bars 19-22 · War Room, 30/60/90, Human Handoff ----------------------
    L("w1", 19, 0.0, "lead", "Op-por-tu-ni-ty War Room: ho-nest lanes",
      "F#3 F#3 F#3 F#3 F#3 A3 B3 A3 A3 B3", "0.25 0.25 0.25 0.25 0.25 0.5 0.75 0.25 0.25 1.0",
      "Opportunity War Room — honest lanes", "Opportunity War Room. Honest lanes."),
    L("w2", 20, 0.0, "lead", "path-ways to ver-i-fy, la-belled and plain",
      "G3 G3 G3 B3 B3 B3 A3 G3 G3 A3", "0.5 0.5 0.25 0.25 0.25 0.5 0.25 0.25 0.25 1.0",
      "pathways to verify — labelled and plain"),
    L("w3", 21, 0.0, "lead", "thir-ty, six-ty, nine-ty: your day by day plan",
      "A3 A3 B3 B3 C#4 C#4 D4 D4 C#4 B3 A3", "0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.5 1.25",
      "30 · 60 · 90 — your day-by-day plan", "Thirty, sixty, ninety. Your day by day plan."),
    L("w4", 22, 0.0, "lead", "Hu-man Hand-off: bring a men-tor in",
      "A3 A3 C#4 C#4 C#4 B3 A3 B3 A3", "0.25 0.25 0.5 0.75 0.5 0.25 0.25 0.25 1.0",
      "Human Handoff — bring a mentor in", "Human Handoff. Bring a mentor in."),
    # ---- bars 23-27 · Mission Control, BYOK, you stay in control ------------
    L("b1", 23, 0.0, "lead", "Mis-sion Con-trol is in your cor-ner",
      "B3 B3 D4 D4 C#4 B3 A3 B3 G3", "0.5 0.5 0.5 0.5 0.5 0.5 0.25 0.25 0.5",
      "Mission Control is in your corner"),
    L("b2", 24, 0.0, "lead", "co-ver let-ters, Lin-ked-In, e-le-va-tor pitch",
      "G3 G3 G3 G3 B3 B3 B3 A3 G3 G3 A3 B3", "0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.25 0.25 1.25",
      "cover letters, LinkedIn, elevator pitch", "Cover letters, LinkedIn, elevator pitch."),
    L("b3", 25, 0.0, "lead", "prac-tise the in-ter-view 'til it feels like you",
      "B3 B3 B3 B3 B3 B3 A3 A3 G3 A3 B3", "0.25 0.25 0.25 0.25 0.25 0.5 0.5 0.25 0.5 0.25 0.75",
      "practise the interview 'til it feels like you", "Practise the interview till it feels like you."),
    L("b4", 26, 0.0, "lead", "your own key, your own choice, works off-line",
      "A3 A3 C4 A3 A3 C4 A3 G3 A3", "0.25 0.5 0.5 0.25 0.5 0.5 0.25 0.25 1.0",
      "your own key, your own choice, works offline"),
    L("b5", 27, 0.0, "anthem", "Sid-dhant Par-desh-i: you stay in con-trol",
      "A3 A3 C#4 C#4 C#4 D4 D4 C#4 B3 A3", "0.25 0.5 0.5 0.25 0.25 0.25 0.5 0.25 0.25 1.0",
      "Siddhant Pardeshi — you stay in control", "Siddhant Pardeshi. You stay in control."),
    # ---- bars 28-30 · finale ------------------------------------------------
    L("f1", 28, 0.0, "call", "Se-cond Mis-sion", "A3 A3 D4 D4", "0.5 0.25 1.0 0.25", "SecondMission!"),
    L("f2", 28, 2.0, "response", "Skills to ca-reers", "D4 B3 G3 A3", "0.5 0.25 0.25 1.0", "Skills to careers!"),
    L("f3", 29, 0.0, "anthem", "Se-cond Mis-sion: this one's for you",
      "G3 G3 A3 B3 A3 B3 C#4 D4", "0.5 0.5 0.5 0.5 0.5 0.5 0.5 1.5", "SecondMission — this one's for you"),
    S("out", 30, 0.5, "tag", "Built by Siddhant Pardeshi.", "Built by Siddhant Pardeshi"),
]

# Which voices sing each kind of line.
CAST = {
    "lead": "en-IN-NeerjaNeural",
    "harmony": "mr-IN-AarohiNeural",
    "octave": "en-IN-PrabhatNeural",
    "tag": "en-IN-PrabhatNeural",
    "hi": "hi-IN-SwaraNeural",
    "mr": "mr-IN-AarohiNeural",
}
PARTS = {
    "call": ["lead"],
    "lead": ["lead"],
    "response": ["lead", "harmony", "octave"],
    "anthem": ["lead", "harmony", "octave"],
}
# The TTS engine's own prosody control, in Hz: speak each line a little higher so
# the sung notes need only small shifts (measured per voice — see scripts/anthem/README.md).
TTS_PITCH = {"en-IN-NeerjaNeural": 40, "mr-IN-AarohiNeural": 30, "en-IN-PrabhatNeural": 30}

# Major scale of the performed key (G), used to build the harmony a third below.
KEY_ROOT = 7  # G
SCALE = [0, 2, 4, 5, 7, 9, 11]
_PC = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def third_below(m: int) -> int:
    """The scale note two scale steps below MIDI `m` (snaps the melody note into the key first)."""
    pcs = {(KEY_ROOT + s) % 12: i for i, s in enumerate(SCALE)}
    if m % 12 not in pcs:
        return m - 4
    deg = pcs[m % 12]
    octave = (m - KEY_ROOT) // 12
    return octave * 12 + KEY_ROOT + SCALE[(deg - 2) % 7] - (12 if deg - 2 < 0 else 0)


def chord_pcs(bar: int, beat: float):
    """Pitch classes of the chord sounding at (bar, beat) in the performed key."""
    sym = CHORDS[bar]
    if "/" in sym:
        sym = sym.split("/")[0 if beat < 2 else 1]
    root = _PC[sym[:-1] if sym[-1] == "m" else sym] + TRANSPOSE
    minor = sym.endswith("m")
    return {(root) % 12, (root + (3 if minor else 4)) % 12, (root + 7) % 12}


def snap_to_chord(m: float, bar: int, beat: float) -> int:
    """The chord tone nearest to a sung pitch — used by the low male voice, which chants the
    response in its own register. Snapping is octave-safe: a pitch measured an octave out
    still lands on a chord tone."""
    pcs = chord_pcs(bar, beat)
    cands = [n for n in range(int(round(m)) - 7, int(round(m)) + 8) if n % 12 in pcs]
    return min(cands, key=lambda n: (abs(n - m), n))


def beats_to_time(b: float) -> float:
    return b * BEAT


def line_start_beat(line) -> float:
    return (line["bar"] - 1) * BAR_BEATS + line["beat"]


def syllables(line):
    """[(word_index, syllable_text), ...] for a sung line."""
    out = []
    for wi, w in enumerate(line["syl"].split()):
        for s in w.split("-"):
            out.append((wi, s))
    return out


def words(line):
    return line["syl"].split()


def validate() -> None:
    """Fail loudly if the composition data is inconsistent."""
    ids = set()
    for ln in LINES:
        if ln["id"] in ids:
            raise ValueError("duplicate line id " + ln["id"])
        ids.add(ln["id"])
        if ln["spoken"]:
            continue
        n_syl = len(syllables(ln))
        if not (n_syl == len(ln["notes"]) == len(ln["durs"])):
            raise ValueError(f"{ln['id']}: {n_syl} syllables, {len(ln['notes'])} notes, {len(ln['durs'])} durations")
        for n in ln["notes"]:
            midi(n)
        end_beat = line_start_beat(ln) + sum(ln["durs"])
        if end_beat > BARS * BAR_BEATS + 1e-9:
            raise ValueError(f"{ln['id']}: runs past the end of the song")
        if ln["bar"] not in CHORDS:
            raise ValueError(f"{ln['id']}: bar {ln['bar']} has no chord")
    for bar in range(1, BARS + 1):
        if bar not in CHORDS:
            raise ValueError(f"bar {bar} has no chord")
    # sung lines may not overlap in time within the same kind of part
    for kind in PARTS:
        starts = {}
        for ln in LINES:
            if ln["spoken"] or ln["kind"] not in PARTS or not set(PARTS[ln["kind"]]) & set(PARTS[kind]):
                continue
            for part in PARTS[ln["kind"]]:
                if part in PARTS[kind]:
                    starts.setdefault(part, []).append((line_start_beat(ln), line_start_beat(ln) + sum(ln["durs"]), ln["id"]))
        for part, spans in starts.items():
            spans.sort()
            for (a0, a1, ai), (b0, b1, bi) in zip(spans, spans[1:]):
                if a1 > b0 + 1e-6:
                    raise ValueError(f"{part}: '{ai}' overlaps '{bi}' ({a1:.2f} > {b0:.2f})")


if __name__ == "__main__":
    validate()
    sung = [l for l in LINES if not l["spoken"]]
    print(f"{TITLE}: {BARS} bars, {DURATION:.2f}s, {len(LINES)} lines, {sum(len(syllables(l)) for l in sung)} syllables — valid")
