"""The singing pipeline: neural text-to-speech words, tuned syllable by syllable.

How a sung note is made
-----------------------
1. The whole line is spoken by a neural TTS voice; word start times arrive with
   the audio (WordBoundary events) and are snapped to the nearest energy rise.
2. Each word is cut from the audio at its onset and split into syllables at the
   quietest points of its 300-3000 Hz energy curve.
3. Every syllable is pitch-shifted to its melody note and time-stretched to its
   rhythmic slot with Rubber Band (formants preserved, so the voice stays the
   same person). Long notes are sustained on the syllable's vowel nucleus
   instead of smearing its consonants.
4. The result is measured again; any pitch drift past a quarter tone is
   corrected in a second pass, so notes land in tune.

No human recording and no sample is used anywhere. The voice is synthetic and
labelled as such in the README and transcript.
"""

import asyncio
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

import dsp
from dsp import SR, nsamp

if hasattr(sys.stdout, "reconfigure"):  # Windows consoles default to a legacy code page
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

import edge_tts  # noqa: E402

# How many beats each spoken line may take (it is only sped up if it overruns).
SPOKEN_SLOT = {"tag": 3.6, "hi": 2.0, "mr": 1.6, "out": 4.4}


# ------------------------------------------------------------------ TTS
def _cache_path(cache_dir: Path, text: str, voice: str, rate: int, pitch: int) -> Path:
    key = hashlib.sha256(f"{voice}|{rate}|{pitch}|{text}".encode("utf-8")).hexdigest()[:20]
    return dsp.safe_join(cache_dir, "tts", key + ".npz")


async def _stream(text: str, voice: str, rate: int, pitch: int):
    audio, words = bytearray(), []
    comm = edge_tts.Communicate(text, voice, rate=f"{rate:+d}%", pitch=f"{pitch:+d}Hz", boundary="WordBoundary")
    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            audio += chunk["data"]
        elif chunk["type"] == "WordBoundary":
            words.append([chunk["text"], chunk["offset"] / 1e7, chunk["duration"] / 1e7])
    return bytes(audio), words


def _decode_mp3(data: bytes):
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "mp3", "-i", "pipe:0",
         "-f", "f32le", "-ar", "44100", "-ac", "1", "pipe:1"],
        input=data, capture_output=True, shell=False,
    )
    if res.returncode != 0:
        raise RuntimeError(res.stderr.decode("utf-8", "replace")[-600:])
    return dsp.from_bytes(res.stdout, 1)


async def speak(text: str, voice: str, rate: int, cache_dir: Path, pitch: int = 0):
    """Audio (mono float64) + [(word, start_s, dur_s), ...] for one spoken line, disk-cached.

    `pitch` (Hz) is the TTS engine's own prosody control: speaking the line higher
    natively means the sung notes need smaller shifts.
    """
    path = _cache_path(cache_dir, text, voice, rate, pitch)
    if path.exists():
        z = np.load(path, allow_pickle=False)
        return z["x"].astype(np.float64), [tuple(w) for w in json.loads(str(z["words"]))]
    data, words = await _stream(text, voice, rate, pitch)
    x = _decode_mp3(data)
    path.parent.mkdir(parents=True, exist_ok=True)
    np.savez(path, x=x.astype(np.float32), words=np.array(json.dumps(words)))
    return x, words


# ------------------------------------------------------------------ segmentation
def frame_db(x: np.ndarray, hop_s=0.005):
    hop = nsamp(hop_s)
    frames = max(1, 1 + (len(x) - hop) // hop)
    env = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) for i in range(frames)])
    return 20.0 * np.log10(env + 1e-7), hop


def voiced_span(x: np.ndarray, thr_db=-42.0):
    """(start, end) sample indices of the audible part of x."""
    db, hop = frame_db(x)
    loud = np.where(db > db.max() + thr_db)[0]
    if not len(loud):
        return 0, len(x)
    return loud[0] * hop, min(len(x), (loud[-1] + 1) * hop)


def snap_starts(x: np.ndarray, starts, win=0.06):
    """Move reported word starts onto the nearest strong energy rise (±`win` seconds)."""
    db, hop = frame_db(x)
    rise = np.maximum(0.0, db[2:] - db[:-2])
    reach = int(win / 0.005)
    out = []
    for s in starts:
        c = int(s * SR) // hop
        lo, hi = max(1, c - reach), min(len(rise), c + reach)
        k = lo + int(np.argmax(rise[lo:hi])) if hi > lo else c
        out.append(k * hop / SR if rise[k] > 4.0 else s)
    return out


def syllable_boundaries(seg: np.ndarray, n: int):
    """Sample indices inside `seg` where a word of `n` syllables is cut (n - 1 boundaries)."""
    if n <= 1 or len(seg) < nsamp(0.08) * n:
        return []
    hop = nsamp(0.01)
    band = dsp.bp(seg, 300, 3000)
    frames = 1 + (len(band) - hop) // hop
    if frames < 3 * n:
        return [int(len(seg) * k / n) for k in range(1, n)]
    env = np.array([np.sqrt(np.mean(band[i * hop:(i + 1) * hop] ** 2)) for i in range(frames)])
    env = np.convolve(env, [0.25, 0.5, 0.25], mode="same")
    env = env / (env.max() + 1e-12)
    gap = 5  # at least 50 ms between two cuts
    cand = [i for i in range(gap, frames - gap) if env[i] <= env[i - 1] and env[i] <= env[i + 1]]
    if len(cand) < n - 1:
        return [int(len(seg) * k / n) for k in range(1, n)]
    # dynamic programming: pick n-1 cuts with the lowest total energy, spaced by `gap`
    layers = [[(0, -gap, 0.0, None)]]
    for _ in range(n - 1):
        layer = []
        for c in cand:
            best = None
            for pk, pc, cost, _ in layers[-1]:
                if c - pc >= gap and (best is None or cost < best[0]):
                    best = (cost, pk)
            if best is not None:
                layer.append((len(layers), c, best[0] + env[c], best[1]))
        if not layer:
            return [int(len(seg) * k / n) for k in range(1, n)]
        layers.append(layer)
    cuts = []
    node = min(layers[-1], key=lambda t: t[2])
    while node is not None and node[1] >= 0:
        cuts.append(node[1] * hop)
        node = next((t for t in layers[node[0]] if t[1] == node[3]), None)
    return sorted(cuts)


# ------------------------------------------------------------------ one note
def _nucleus(seg: np.ndarray, length=0.13):
    """The most reliably voiced ~`length` seconds of `seg` (used to sustain long notes)."""
    f0, voiced, hop = dsp.f0_track(seg, fmin=90, fmax=520)
    if len(voiced) < 4:
        return None
    hop_n = nsamp(hop)
    rms = np.array([np.sqrt(np.mean(seg[i * hop_n:(i + 1) * hop_n] ** 2)) for i in range(len(voiced))])
    win = min(max(2, int(round(length / hop))), len(voiced))
    sums = np.convolve(voiced * rms, np.ones(win), mode="valid")
    start = int(np.argmax(sums))
    a = max(0, start * hop_n - nsamp(0.015))
    b = min(len(seg), (start + win) * hop_n + nsamp(0.015))
    return seg[a:b] if b - a > nsamp(0.07) else None


def _fit(x: np.ndarray, n: int):
    """Exact length n: trim (with a short tail fade) or zero-pad."""
    if len(x) >= n:
        y = np.array(x[:n], copy=True)
        f = min(nsamp(0.012), n // 2)
        if f:
            y[n - f:] *= np.linspace(1.0, 0.0, f)
        return y
    return np.concatenate([x, np.zeros(n - len(x))])


def word_bases(x: np.ndarray, starts, end_s: float, fmin=65, fmax=700):
    """One YIN-median pitch per word (words are long enough; syllables are not).

    Melodies span an octave, so words are NOT validated against a line median —
    a wide-intonation word can legitimately sit far from the line's centre.
    """
    out = []
    for i, s in enumerate(starts):
        e = starts[i + 1] if i + 1 < len(starts) else end_s
        seg = x[nsamp(s):max(nsamp(e), nsamp(s) + nsamp(0.08))]
        va, vb = voiced_span(seg)
        seg = seg[va:vb]
        f0, voiced, _ = dsp.f0_track(seg, fmin=fmin, fmax=fmax)
        out.append(float(dsp.ftom(np.median(f0[voiced]))) if int(voiced.sum()) >= 4 else None)
    return out


def sing_syllable(seg: np.ndarray, dur: float, target: float, word_base, fallback_midi: float, gap=0.03, target_fn=None):
    """Sing `seg` for `dur` seconds, landing on `target`.

    The base pitch is the syllable's own YIN median when it agrees with its word
    median (within 6 st — real intra-word intonation), else the word median (octave
    flips disagree by ~12 and are rejected). With `target_fn`, the note comes from
    that function of the base instead (the chord-chant mode of the low male voice).

    Post-render verification only fires when the measurement is trustworthy
    (>= 4 voiced frames) and the residual is in (0.25, 1.5] semitones — larger
    residuals are tracker slips on short fragments, and "fixing" them would
    damage a correctly shifted note.
    """
    a, b = voiced_span(seg)
    seg = seg[a:b]
    if len(seg) < nsamp(0.05):
        seg = np.concatenate([seg, np.zeros(nsamp(0.05) - len(seg))])
    d0 = len(seg) / SR
    out_n = max(nsamp(0.07), nsamp(dur - gap))
    f0, voiced, _ = dsp.f0_track(seg, fmin=65, fmax=700)
    syl_base = float(dsp.ftom(np.median(f0[voiced]))) if int(voiced.sum()) >= 4 else None
    if word_base is None or syl_base is None or abs(syl_base - word_base) > 6:
        base = word_base if word_base is not None else (fallback_midi if syl_base is None or abs(syl_base - fallback_midi) > 9 else syl_base)
    else:
        base = syl_base
    if target_fn is not None:
        target = target_fn(base)
    ratio = 2.0 ** ((target - base) / 12.0)
    octave_safe = False
    if not 0.4 <= ratio <= 2.5:                    # base was mis-measured by an octave: re-aim
        tgt2 = target - 12.0 if ratio > 2.5 else target + 12.0
        if 0.4 <= 2.0 ** ((tgt2 - base) / 12.0) <= 2.5:
            target, ratio, octave_safe = tgt2, 2.0 ** ((tgt2 - base) / 12.0), True
    head_n = min(out_n, nsamp(d0 * 1.45))          # the articulated syllable, stretched <= 1.45x
    tempo = d0 / (head_n / SR)
    head = dsp.stretch(seg, tempo, ratio) if abs(tempo - 1.0) > 1e-3 or abs(ratio - 1.0) > 1e-4 else seg.copy()
    head = _fit(head, head_n)
    rest = out_n - head_n
    sustained = False
    if rest > nsamp(0.06):
        nuc = _nucleus(seg)
        if nuc is not None:
            sustained = True
            need = rest / SR + 0.06
            sus = _fit(dsp.stretch(nuc, (len(nuc) / SR) / need, ratio), rest + nsamp(0.06))
            xf = min(nsamp(0.025), len(head) // 2, len(sus) // 2)
            head = np.concatenate([head[:head_n - xf], sus[:xf] * np.linspace(0, 1, xf) + head[head_n - xf:] * np.linspace(1, 0, xf), sus[xf:]])
        else:
            head = _fit(dsp.stretch(seg, d0 / (out_n / SR), ratio), out_n)
    out = dsp.fade(_fit(head, out_n), 0.004, 0.03)
    # verify on the rendered note: YIN median over voiced frames, correction bounded
    f0, voiced, _ = dsp.f0_track(out[nsamp(0.02):max(len(out) - nsamp(0.03), nsamp(0.05))], fmin=65, fmax=760)
    got, corrected = None, False
    if int(voiced.sum()) >= 4:
        got = float(dsp.ftom(np.median(f0[voiced])))
        err = got - target
        if 0.25 < abs(err) <= 1.5:
            out = dsp.fade(_fit(dsp.stretch(out, 1.0, 2.0 ** (-err / 12.0)), out_n), 0.004, 0.03)
            corrected = True
    return out, dict(base=base, target=target, got=got, corrected=corrected, sustained=sustained, octave_safe=octave_safe)


def fit_spoken(x: np.ndarray, max_dur: float):
    """A spoken line at its own pitch, sped up gently only if it would overrun its slot."""
    a, b = voiced_span(x)
    x = x[a:b]
    d0 = len(x) / SR
    if d0 > max_dur:
        x = dsp.stretch(x, d0 / max_dur, 1.0)[:nsamp(max_dur)]
    return dsp.fade(x, 0.004, 0.04)


# ------------------------------------------------------------------ lines
def tts_text(line) -> str:
    return line["text"] or " ".join(w.replace("-", "") for w in line["syl"].split())


def _norm(words):
    return [re.sub(r"[^a-z0-9\u0900-\u097F']", "", w.lower()) for w in words]


def _even_words(a, b, words):
    """Word timings when the TTS tokeniser disagrees with ours: split by word length."""
    letters = np.array([max(2, len(w)) for w in words], dtype=np.float64)
    edges = a + (b - a) * np.concatenate([[0.0], np.cumsum(letters) / letters.sum()])
    return [(w, edges[i] / SR, (edges[i + 1] - edges[i]) / SR) for i, w in enumerate(words)]


async def render_line(line, voice: str, transpose: int, shift, song, cache_dir: Path, sem, report):
    """[(start_s, audio), ...] for one lyric line sung by one voice.

    `shift` is 0 (melody), -12 (octave below) or "third" (a diatonic third below each note).
    """
    beat = song.BEAT
    start_beat = song.line_start_beat(line)
    if line["spoken"]:
        async with sem:
            x, _ = await speak(line["text"], voice, 0, cache_dir)
        return [(start_beat * beat, fit_spoken(x, SPOKEN_SLOT.get(line["id"], 2.5) * beat))]

    syl = song.syllables(line)
    target_span = sum(line["durs"]) * beat
    text = tts_text(line)
    pitch = song.TTS_PITCH.get(voice, 0)
    async with sem:
        x, words = await speak(text, voice, 0, cache_dir, pitch)
    a, b = voiced_span(x)
    natural = (b - a) / SR
    # legibility guard: even at the TTS engine's maximum +30% rate the line's
    # natural duration must basically fit its slot. (Per-syllable density is
    # already refused by song.validate's 0.4-beat minimum.) Past this point the
    # render would be fast-forward babble — refuse loudly instead.
    if natural > target_span * 1.75:
        raise ValueError(
            f"{line['id']}: lyric too dense — {natural:.2f}s of natural speech in {target_span:.2f}s of music; "
            "thin the lyric or lengthen the line"
        )
    rate = int(np.clip(round((natural / (target_span / 1.18) - 1.0) * 100), -30, 30))
    if abs(rate) >= 6:                               # re-speak so syllables need only a light stretch
        async with sem:
            x, words = await speak(text, voice, rate, cache_dir, pitch)
        a, b = voiced_span(x)
    own_words = song.words(line)
    if _norm([w[0] for w in words]) != _norm(own_words):
        words = _even_words(a, b, own_words)
    starts = snap_starts(x, [w[1] for w in words])
    starts[0] = min(starts[0], a / SR)
    for i in range(1, len(starts)):                  # keep starts increasing
        starts[i] = max(starts[i], starts[i - 1] + 0.05)
    line_median = dsp.median_note(x[a:b], fmin=65, fmax=700) or 60.0
    wbase = word_bases(x, starts, b / SR)            # one YIN median per word
    out, cursor = [], start_beat
    for idx, (wi, syl_text) in enumerate(syl):
        siblings = [i for i, (ww, _) in enumerate(syl) if ww == wi]
        order = siblings.index(idx)
        ws = nsamp(starts[wi])
        we = nsamp(starts[wi + 1]) if wi + 1 < len(starts) else b
        chunk = x[ws:max(we, ws + nsamp(0.06))]
        va, vb = voiced_span(chunk)
        chunk = chunk[va:vb]
        edges = [0] + syllable_boundaries(chunk, len(siblings)) + [len(chunk)]
        if len(edges) < len(siblings) + 1:          # chunk too short for detected cuts: split evenly
            edges = [0] + [int(len(chunk) * k / len(siblings)) for k in range(1, len(siblings))] + [len(chunk)]
        seg = chunk[edges[order]:edges[order + 1]]
        note_midi = song.midi(line["notes"][idx]) + transpose
        target_fn = None
        if shift == "third":
            target = song.third_below(note_midi)
        elif shift == "snap":
            bar, at = line["bar"], line["beat"] + (cursor - start_beat)
            target_fn = lambda base_m, bar=bar, at=at: song.snap_to_chord(base_m, bar, at)  # noqa: E731
            target = 0
        else:
            target = note_midi + shift
        audio, rep = sing_syllable(seg, line["durs"][idx] * beat, target, wbase[wi], line_median, target_fn=target_fn)
        rep.update(id=line["id"], syl=syl_text, beat=round(cursor, 2))
        report.append(rep)
        out.append((cursor * beat, audio))
        cursor += line["durs"][idx]
    return out


async def render_vocals(song, total_s: float, cache_dir: Path, transpose: int, only=None):
    """All vocal stems -> ({"lead","harmony","octave","spoken": mono arrays}, tuning report).

    The harmony voice sings a diatonic third below the melody; the low male voice
    chants each syllable on the nearest chord tone of its own register. `only`
    limits the work to those line ids (for tests).
    """
    n = nsamp(total_s)
    stems = {k: np.zeros(n) for k in ("lead", "harmony", "octave", "spoken")}
    report, sem = [], asyncio.Semaphore(4)
    jobs = []
    for line in song.LINES:
        if only and line["id"] not in only:
            continue
        if line["spoken"]:
            jobs.append((line, line["kind"], 0, "spoken"))
        else:
            for part in song.PARTS[line["kind"]]:
                jobs.append((line, part, {"octave": "snap", "harmony": "third"}.get(part, 0), part))
    for line, part, shift, bus in jobs:
        pieces = await render_line(line, song.CAST[part], transpose, shift, song, cache_dir, sem, report)
        for at, audio in pieces:
            i = nsamp(at)
            j = min(n, i + len(audio))
            if j > i:
                stems[bus][i:j] += audio[:j - i]
    return stems, report
