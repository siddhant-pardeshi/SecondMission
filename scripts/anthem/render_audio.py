"""Render the full anthem: vocals + synthesized instruments -> master MP3s + cues.json.

Outputs (all under public/anthem/, created from validated path parts):
  anthem.mp3                 the full mix (vocals + instruments)
  anthem-instrumental.mp3    instruments only (for reuse/remix)
  cues.json                  line + section timing for the video engine, captions and player

The mix is EBU R128 normalised to about -14 LUFS (streaming standard) with a -1 dBTP
ceiling, so phone speakers get intelligible vocals without over-compression. This
module spawns no processes: every ffmpeg call lives in dsp.py.
"""

import asyncio
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import dsp  # noqa: E402
import song  # noqa: E402
import vocal  # noqa: E402

ASSETS = dsp.repo_root() / "public" / "anthem"   # Next serves public/*; README links the same paths
CACHE = dsp.repo_root() / "tmp" / "anthem-cache"
TAIL = 1.9                      # seconds of ring-out after the last bar
TOTAL = song.DURATION + TAIL

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


# ============================================================ instruments
def kick(n, tune=52.0):
    t = dsp.t_axis(n)
    f = np.maximum(tune * np.exp(-t / 0.05), 41.0)
    ph = dsp.TAU * np.cumsum(f) / dsp.SR
    body = np.sin(ph) * np.exp(-t / 0.11)
    click = dsp.bp(dsp.noise(n, 101)[:n], 900, 3400)[:n] * np.exp(-t / 0.012) * 0.3
    return dsp.fade(body * 1.1 + click, 0.001, 0.05)


def snare(n, seed=7, bright=1.0):
    t = dsp.t_axis(n)
    noise = dsp.bp(dsp.noise(n, seed), 240, 9000 * bright)[:n]
    tone = dsp.sine(186, n) * np.exp(-t / 0.03)
    return dsp.fade((noise * np.exp(-t / 0.075) * 1.15 + tone * 0.5), 0.001, 0.05)


def hat(n, seed=9, open_=False):
    t = dsp.t_axis(n)
    nz = dsp.fft_filter(dsp.noise(n, seed), hp=6800, order=3)[:n]
    return dsp.fade(nz * np.exp(-t / (0.09 if open_ else 0.021)) * 0.9, 0.0005, 0.02)


def bass_note(midi_n, n):
    """Fingered-style bass: saw through a low-pass with a pluck envelope + sine sub."""
    f = dsp.mtof(midi_n)
    env = dsp.adsr(n, 0.004, 0.16, 0.55, 0.10)
    body = dsp.fft_filter(dsp.saw(f, n, nh=44), lp=760, order=2)[:n]
    sub = dsp.sine(f / 2, n) * 0.55
    return dsp.fade((body + sub) * env, 0.002, 0.05)


def pluck(midi_n, n, bright=1500):
    f = dsp.mtof(midi_n)
    env = dsp.adsr(n, 0.003, 0.28, 0.18, 0.16)
    body = dsp.fft_filter(dsp.saw(f, n, nh=30), lp=bright, order=2)[:n]
    return dsp.fade(body * env, 0.002, 0.08)


def pad_chord(midis, n, lp=1350, detune=0.006):
    """Two detuned saw layers per chord tone, slow attack, stereo-spread via phase."""
    out = np.zeros((n, 2))
    for k, m in enumerate(midis):
        f = dsp.mtof(m)
        env = dsp.adsr(n, 0.35, 0.4, 0.8, 0.7)
        for d, w in ((1.0 + detune, 1.0), (1.0 - detune, 0.8)):
            saw = dsp.fft_filter(dsp.saw(f * d, n, nh=26), lp=lp, order=2)[:n]
            pan = 0.5 + 0.35 * np.sin(k * 2.1 + (0.7 if w < 0.9 else -0.7))
            out[:, 0] += saw * env * w * (1 - pan) * 0.5
            out[:, 1] += saw * env * w * pan * 0.5
    return out / max(1, len(midis))


def riser(n, seed=23):
    """Noise sweep rising into a section boundary."""
    t = dsp.t_axis(n)
    nz = dsp.noise(n, seed)
    env_idx = (t / max(t[-1], 1e-6)) ** 2.2
    out = dsp.sweep_lp(nz, [500, 900, 1600, 2800, 5200, 8200], env_idx)[:n]
    return out * env_idx


def crash(n, seed=31):
    t = dsp.t_axis(n)
    nz = dsp.fft_filter(dsp.noise(n, seed), hp=3800, order=2)[:n]
    return dsp.fade(nz * np.exp(-t / 0.55), 0.002, 0.3)


# ============================================================ arrangement
def drum_pattern(bar):
    """(kick, snare, hat8, hat16, openhat) hit positions in beats within the bar."""
    if bar in (1, 2):                                   # hook: straight and confident
        return dict(k=[0, 2, 4, 6, 7.5], s=[4], h=[0, 1, 2, 3, 4, 0.5, 5, 6, 7], o=[])
    if bar in (3, 4):                                   # verse: hats + bass pulse
        return dict(k=[0, 6], s=[], h=[0, 1, 2, 3, 4, 5, 6, 7], o=[])
    if bar == 5:
        return dict(k=[0, 4.5], s=[4], snareless=True, h=[0, 2, 4, 6], o=[])
    if bar in (6, 7):
        return dict(k=[0, 4, 6], s=[4], h=[0, 1, 2, 3, 4, 5, 6, 7], o=[])
    if bar in (8, 9):                                   # voice section: breathing room
        return dict(k=[0], s=[], h=[0, 2, 4, 6], o=[])
    if bar == 10:
        return dict(k=[0, 4], s=[4], h=[0, 2, 4, 6], o=[7])   # riser lands here
    if bar in (11, 12, 13, 14):                         # chorus: full
        return dict(k=[0, 2, 4, 6, 7.5], s=[4, 7], h=[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5], o=[3.5])
    if bar in (15, 16, 17, 18):
        return dict(k=[0, 4, 6], s=[4], h=[0, 1, 2, 3, 4, 5, 6, 7], o=[])
    if bar in (19, 20):
        return dict(k=[0, 4], s=[4], h=[0, 2, 4, 6], o=[])
    if bar in (21, 22):
        return dict(k=[0, 3, 4, 6], s=[4, 7], h=[0, 1, 2, 3, 4, 5, 6, 7], o=[])
    if bar in (23, 24, 25, 26):
        return dict(k=[0, 2, 4, 6], s=[4, 7], h=[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6, 7, 7.5], o=[])
    if bar == 27:
        return dict(k=[0, 2, 4, 5, 6, 7], s=[4, 7], h=[0, 1, 2, 3, 4, 5, 6, 7], o=[7])
    if bar in (28, 29):                                 # finale: everything
        return dict(k=[0, 2, 4, 6, 7.5], s=[4, 7], h=[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5], o=[3.5])
    return dict(k=[0], s=[], h=[], o=[])                # bar 30: ring-out


BASS_PATTERN = {          # 8th-grid scale degrees relative to the chord root (semitones)
    "hook": [0, None, 0, 7, 0, None, 12, 7],
    "verse": [0, None, 0, None, 7, None, 0, 10],
    "chorus": [0, 0, 7, 0, 0, 10, 7, 12],
    "sparse": [0, None, None, None, 7, None, None, None],
}


def bass_style(bar):
    if bar in (1, 2):
        return BASS_PATTERN["hook"], 0.9
    if bar in (3, 4, 5, 6, 7):
        return BASS_PATTERN["verse"], 0.75
    if bar in (8, 9):
        return BASS_PATTERN["sparse"], 0.5
    if bar in (10, 19, 20):
        return BASS_PATTERN["verse"], 0.7
    if bar in (11, 12, 13, 14, 21, 22, 23, 24, 25, 26, 27, 28, 29):
        return BASS_PATTERN["chorus"], 0.9
    return BASS_PATTERN["verse"], 0.7


def chord_midis(sym, transpose):
    """Voicing: root around G3 (MIDI 55), spread triad, in the performed key."""
    if "/" in sym:
        sym = sym.split("/")[0]
    root_pc = song._PC[sym[:-1] if sym[-1] == "m" else sym]
    minor = sym.endswith("m")
    root = 55 + ((root_pc + transpose - 7) % 12)          # near G3
    third = 3 if minor else 4
    return [root, root + third, root + 7, root + 12]


def render_instruments():
    """The full instrumental bed, stereo (n, 2). Deterministic."""
    n = dsp.nsamp(TOTAL)
    drums = np.zeros((n, 2))
    bass = np.zeros((n, 2))
    pads = np.zeros((n, 2))
    plucks = np.zeros((n, 2))
    fx = np.zeros((n, 2))
    beat = song.BEAT
    TR = song.TRANSPOSE

    def at(bar, beat_pos):
        return dsp.nsamp(((bar - 1) * 4 + beat_pos) * beat)

    for bar in range(1, song.BARS + 1):
        pat = drum_pattern(bar)
        sec = next(name for name, b0, b1, _ in song.SECTIONS if b0 <= bar <= b1)
        for b in pat["k"]:
            i = at(bar, b)
            w = kick(dsp.nsamp(0.26))
            j = min(n, i + len(w))
            drums[i:j, 0] += w[:j - i] * 0.9
            drums[i:j, 1] += w[:j - i] * 0.9
        for b in pat["s"]:
            i = at(bar, b)
            w = snare(dsp.nsamp(0.20), seed=7 + bar)
            j = min(n, i + len(w))
            drums[i:j] += w[:j - i, None] * 0.5
        for b in pat["h"]:
            i = at(bar, b)
            w = hat(dsp.nsamp(0.06), seed=90 + int(b * 2))
            j = min(n, i + len(w))
            g = 0.30 if b % 1 == 0 else 0.18
            drums[i:j, 0] += w[:j - i] * g * 0.8
            drums[i:j, 1] += w[:j - i] * g * 1.0
        for b in pat["o"]:
            hat_w = hat(dsp.nsamp(0.24), seed=130 + bar, open_=True)
            i = at(bar, b)
            j = min(n, i + len(hat_w))
            drums[i:j] += hat_w[:j - i, None] * 0.26
        if bar in (7, 10, 14, 18, 22, 27):              # fills at section ends
            for k, b in enumerate([5.0, 5.5, 6.0, 6.5, 7.0, 7.5]):
                i = at(bar, b)
                w = snare(dsp.nsamp(0.14), seed=200 + k) * (0.25 + 0.12 * k)
                j = min(n, i + len(w))
                drums[i:j] += w[:j - i, None] * 0.5
        sym0 = song.CHORDS[bar]
        halves = sym0.split("/") if "/" in sym0 else [sym0]
        pattern, gain = bass_style(bar)
        for half_i, hs in enumerate(halves):
            root_sym = hs[:-1] if hs[-1] == "m" else hs
            root_off = song._PC[root_sym] + TR - 7
            for k, deg in enumerate(pattern):
                bpos = k * 0.5 + (2.0 if half_i else 0.0)
                if bpos >= 4 or deg is None:
                    continue
                i = at(bar, bpos)
                m = 36 + (root_off % 12) + deg          # around C2..B2
                w = bass_note(m, dsp.nsamp(0.42))
                j = min(n, i + len(w))
                bass[i:j] += w[:j - i, None] * gain * 0.42
        spans = [(0, 4)] if "/" not in sym0 else [(0, 2), (2, 4)]
        for (b0, b1) in spans:
            sym = sym0.split("/")[0 if b0 == 0 else 1] if "/" in sym0 else sym0
            voic = chord_midis(sym, TR)
            i = at(bar, b0)
            w = pad_chord(voic, dsp.nsamp((b1 - b0) * beat + 0.30))
            j = min(n, i + len(w))
            pads[i:j] += w[:j - i] * (0.75 if bar not in (8, 9) else 1.0)
        if sec in ("hook", "chorus", "finale"):
            for ln in song.LINES:
                if ln["spoken"] or ln["bar"] != bar:
                    continue
                for idx, note in enumerate(ln["notes"]):
                    i = at(ln["bar"], ln["beat"] + sum(ln["durs"][:idx]))
                    m = song.midi(note) + TR + 12
                    w = pluck(m, dsp.nsamp(min(ln["durs"][idx] * beat + 0, 0.7)))
                    j = min(n, i + len(w))
                    plucks[i:j] += w[:j - i, None] * (0.30 if sec != "hook" else 0.36)
        elif bar in (15, 16, 17, 18, 19, 20):
            voic = chord_midis(song.CHORDS[bar].split("/")[0], TR)
            seq = [voic[0] + 12, voic[1] + 12, voic[2] + 12, voic[1] + 12,
                   voic[0] + 12, voic[2] + 12, voic[1] + 12, voic[2] + 12]
            for k, m in enumerate(seq):
                i = at(bar, k * 0.5)
                w = pluck(m, dsp.nsamp(0.30), bright=1900)
                j = min(n, i + len(w))
                pan = 0.5 + 0.3 * np.sin(k * 1.7)
                plucks[i:j, 0] += w[:j - i] * (1 - pan) * 0.17
                plucks[i:j, 1] += pan * 0.17 * w[:j - i]
    # transitions: risers into the chorus and the finale, crashes on the downbeats
    for bars, length in (((9.0, 11.0), 2.0), ((26.0, 28.0), 2.0)):
        i0 = dsp.nsamp((bars[0] - 1) * 4 * beat)
        w = riser(dsp.nsamp(length * 4 * beat))
        j = min(n, i0 + len(w))
        fx[i0:j] += w[:j - i0, None] * 0.20
    for bar in (11, 28):
        i = at(bar, 0)
        w = crash(dsp.nsamp(1.8))
        j = min(n, i + len(w))
        fx[i:j] += w[:j - i, None] * 0.22
    return dict(drums=drums, bass=bass, pads=pads, plucks=plucks, fx=fx)


# ============================================================ mix + export
def duck_curve(vocal_bus):
    """Instruments dip under the vocal: envelope follower on the vocal bus energy."""
    hop = dsp.nsamp(0.01)
    nf = 1 + (len(vocal_bus) - 1) // hop
    env = np.zeros(nf)
    for i in range(nf):
        seg = vocal_bus[i * hop:(i + 1) * hop]
        env[i] = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0.0
    env = env / (env.max() + 1e-9)
    hot = np.convolve((env > 0.08).astype(np.float64), np.ones(6) / 6.0, mode="same")
    curve = np.repeat(1.0 - 0.30 * np.clip(hot, 0, 1), hop)[:len(vocal_bus)]
    curve = np.convolve(curve, np.ones(64) / 64.0, mode="same")
    return curve


def normalize(stereo, target_lufs=-14.0):
    lufs, tp = dsp.measure_loudness(stereo)
    gain = 10 ** ((target_lufs - lufs) / 20.0) if lufs is not None else 1.0
    out = dsp.limiter(stereo * gain, ceiling=0.79)   # ~-2 dB sample ceiling -> ~-1 dBTP after MP3
    return out, lufs, tp


async def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    print("vocals…")
    stems, report = await vocal.render_vocals(song, TOTAL, CACHE, song.TRANSPOSE)
    good = [r for r in report if r["got"] is not None]
    errs = [abs(r["got"] - r["target"]) for r in good]
    print(f"  syllables: {len(report)}  verified: {len(good)}  median |err| {np.median(errs):.2f} st  within 0.5 st: {100 * np.mean(np.array(errs) <= 0.5):.0f}%")

    print("instruments…")
    inst = render_instruments()

    n = dsp.nsamp(TOTAL)
    vocal_bus = stems["lead"] + stems["harmony"] * 0.55 + stems["octave"] * 0.42
    spoken_bus = stems["spoken"] * 0.85
    duck = duck_curve(np.abs(vocal_bus) + np.abs(spoken_bus))

    inst_mix = (inst["drums"] * 0.72 + inst["bass"] * 0.9 + inst["pads"] * 0.5
                + inst["plucks"] * 0.9 + inst["fx"])

    # space: short room on the vocal bus, delay/echo on the plucks
    vocal_bus = vocal_bus + dsp.reverb(vocal_bus, mix=0.14, seconds=1.1, damp=5200, seed=41)[:, 0]
    inst_mix = inst_mix + dsp.reverb(inst["plucks"], mix=0.22, seconds=1.6, damp=5600, seed=43) * 0.5
    inst_mix = inst_mix + dsp.pingpong_delay(inst["plucks"][:, 0], song.BEAT * 0.75, feedback=0.4, mix=0.16) * 0.7

    bed = inst_mix * duck[:, None]
    vocal_st = np.column_stack([vocal_bus * 0.94 + spoken_bus, vocal_bus * 0.94 + spoken_bus])
    full = bed + vocal_st
    fo = dsp.nsamp(0.7)
    full[len(full) - fo:] *= np.linspace(1.0, 0.0, fo)[:, None]

    print("master…")
    master, lufs, tp = normalize(full)
    instrumental, _, _ = normalize(np.column_stack([bed[:, 0], bed[:, 1]]))
    mp3_path = dsp.safe_join(ASSETS, "anthem.mp3")
    inst_path = dsp.safe_join(ASSETS, "anthem-instrumental.mp3")
    dsp.mp3_write(mp3_path, master)
    dsp.mp3_write(inst_path, instrumental)
    l2, tp2 = dsp.measure_loudness(master)
    print(f"  master: {l2:.1f} LUFS, {tp2:.1f} dBTP  (pre-normalise {lufs:.1f} LUFS)")

    # cues: per-line spans (audio extents) + sections, for video/captions/player
    spans = {}
    for ln in song.LINES:
        end_beats = sum(ln["durs"]) if not ln["spoken"] else vocal.SPOKEN_SLOT.get(ln["id"], 2.5)
        spans[ln["id"]] = dict(start=song.line_start_beat(ln) * song.BEAT,
                               end=(song.line_start_beat(ln) + end_beats) * song.BEAT)
    cues = {
        "title": song.TITLE,
        "creator": song.CREATOR,
        "bpm": song.BPM,
        "duration": round(TOTAL, 3),
        "bars": song.BARS,
        "beat": song.BEAT,
        "transpose": song.TRANSPOSE,
        "lines": [
            dict(id=ln["id"], bar=ln["bar"], beat=ln["beat"], kind=ln["kind"], spoken=ln["spoken"],
                 caption=(ln["cap"] or ln["text"]),
                 start=round(spans[ln["id"]]["start"], 3), end=round(spans[ln["id"]]["end"], 3))
            for ln in song.LINES
        ],
        "sections": [dict(name=name, start=round((b0 - 1) * 4 * song.BEAT, 3), end=round(b1 * 4 * song.BEAT, 3), note=note)
                     for name, b0, b1, note in song.SECTIONS],
        "tuning": {"verified": len(good), "median_err_st": round(float(np.median(errs)), 3) if errs else None,
                   "within_half_st_pct": round(float(100 * np.mean(np.array(errs) <= 0.5)), 1) if errs else None},
        "master": {"lufs": round(l2, 1), "dbtp": round(tp2, 1)},
    }
    dsp.safe_join(ASSETS, "cues.json").write_text(json.dumps(cues, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"  cues.json: {len(cues['lines'])} lines, {len(cues['sections'])} sections")
    print("done:", mp3_path)


if __name__ == "__main__":
    asyncio.run(main())
