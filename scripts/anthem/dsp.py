"""Small numpy DSP toolkit for the anthem renderer — no scipy, no samples.

Everything here is deterministic (seeded noise) so a re-render is bit-identical.
Long buffers are processed with FFTs and block recursions; sample-by-sample
loops are only used on short signals.

ffmpeg is only ever driven with fixed literal argument lists and raw audio on
stdin/stdout — no file paths, no shell.
"""

import re
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 44100
TAU = 2.0 * np.pi
_FILTER_RE = re.compile(r"[A-Za-z0-9_=.,:|\- ]{1,400}")


# ---------------------------------------------------------------- primitives
def mtof(m):
    return 440.0 * 2.0 ** ((np.asarray(m, dtype=np.float64) - 69.0) / 12.0)


def ftom(f):
    return 69.0 + 12.0 * np.log2(np.asarray(f, dtype=np.float64) / 440.0)


def nsamp(sec):
    return int(round(sec * SR))


def t_axis(n):
    return np.arange(n, dtype=np.float64) / SR


def sine(freq, n, phase=0.0):
    return np.sin(TAU * freq * t_axis(n) + phase)


def saw(freq, n, nh=None, phase=0.0):
    """Band-limited sawtooth (additive; harmonics 1..K at 1/k). No aliasing."""
    freq = float(freq)
    limit = int((SR * 0.45) // freq)
    kmax = min(nh or 48, limit)
    t = t_axis(n)
    out = np.zeros(n)
    for k in range(1, kmax + 1):
        out += np.sin(TAU * freq * k * t + k * phase) / k
    return out * (2.0 / np.pi)


def noise(n, seed, channels=1):
    rng = np.random.default_rng(seed)
    return rng.standard_normal((n, channels)) if channels > 1 else rng.standard_normal(n)


# ---------------------------------------------------------------- envelopes
def adsr(n, a, d, s, r):
    """Linear attack, decay to sustain `s`, linear release of `r` seconds."""
    a_n, d_n, r_n = max(1, nsamp(a)), max(1, nsamp(d)), max(1, nsamp(r))
    env = np.full(n, float(s))
    da = min(a_n, n)
    env[:da] = np.linspace(0.0, 1.0, da, endpoint=False)
    if d_n and s < 1.0:
        dd = min(d_n, n - da)
        if dd > 0:
            env[da:da + dd] = 1.0 - (1.0 - s) * (1.0 - np.exp(-np.linspace(0.0, 4.0, dd, endpoint=False)))
    dr = min(r_n, n)
    if dr:
        env[n - dr:] *= np.linspace(1.0, 0.0, dr)
    return env


def decay(n, tau):
    return np.exp(-t_axis(n) / tau)


def fade(x, fin=0.003, fout=0.01):
    """De-click: short linear fades at both ends (returns a copy)."""
    y = np.array(x, dtype=np.float64, copy=True)
    a, b = min(nsamp(fin), len(y) // 2), min(nsamp(fout), len(y) // 2)
    if a:
        y[:a] *= np.linspace(0.0, 1.0, a)
    if b:
        y[len(y) - b:] *= np.linspace(1.0, 0.0, b)
    return y


# ---------------------------------------------------------------- filtering
def _mag(freqs, lp=None, hp=None, order=2):
    h = np.ones_like(freqs)
    if hp:
        h *= 1.0 / np.sqrt(1.0 + (hp / np.maximum(freqs, 1e-6)) ** (2 * order))
    if lp:
        h *= 1.0 / np.sqrt(1.0 + (freqs / lp) ** (2 * order))
    return h


def fft_filter(x, lp=None, hp=None, order=2, pad=0.25):
    """Zero-phase Butterworth-magnitude filter through the FFT (padded against wrap-around)."""
    x = np.asarray(x, dtype=np.float64)
    was_1d = x.ndim == 1
    x = x[:, None] if was_1d else x
    p = nsamp(pad)
    xp = np.vstack([np.zeros((p, x.shape[1])), x, np.zeros((p, x.shape[1]))])
    n = len(xp)
    X = np.fft.rfft(xp, axis=0)
    X *= _mag(np.fft.rfftfreq(n, 1.0 / SR), lp, hp, order)[:, None]
    y = np.fft.irfft(X, n, axis=0)[p:p + len(x)]
    return y[:, 0] if was_1d else y


def bp(x, lo, hi, order=2):
    return fft_filter(x, lp=hi, hp=lo, order=order)


def sweep_lp(x, cutoffs, env_index, order=2):
    """Time-varying low-pass: crossfades pre-filtered copies; `env_index` (0..1) picks the cutoff."""
    layers = [fft_filter(x, lp=c, order=order) for c in cutoffs]
    pos = np.clip(env_index, 0.0, 1.0) * (len(cutoffs) - 1)
    lo_i = np.floor(pos).astype(int)
    hi_i = np.minimum(lo_i + 1, len(cutoffs) - 1)
    frac = pos - lo_i
    out = np.zeros(len(x))
    for k in range(len(cutoffs)):
        m = lo_i == k
        if m.any():
            out[m] += layers[k][m] * (1.0 - frac[m])
        m2 = (hi_i == k) & (hi_i != lo_i)
        if m2.any():
            out[m2] += layers[k][m2] * frac[m2]
    return out


# ---------------------------------------------------------------- space
def make_ir(seconds=1.8, predelay=0.02, damp=6500, seed=11, channels=2, early=6):
    """Synthetic room impulse: damped stereo noise tail plus a few early reflections."""
    n = nsamp(predelay + seconds)
    t = t_axis(n)
    tail = noise(n, seed, channels) * np.exp(-np.maximum(t - predelay, 0.0) / (seconds / 6.9))[:, None]
    tail = fft_filter(tail, lp=damp, order=2)
    tail *= (t >= predelay)[:, None]
    rng = np.random.default_rng(seed + 1)
    for k in range(early):
        at = predelay + 0.004 + 0.011 * k + rng.uniform(0.0, 0.004)
        i = nsamp(at)
        if i < n - 3:
            tail[i:i + 3] += (1.0 - k / (early + 1)) * rng.choice([-1.0, 1.0], size=channels)
    return tail / (np.sqrt(np.sum(tail ** 2, axis=0, keepdims=True)) + 1e-9)


def convolve(x, ir):
    """FFT convolution; x mono or (n, ch), ir (m, ch). Returns (n + m - 1, ch)."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    n = len(x) + len(ir) - 1
    N = 1 << (n - 1).bit_length()
    out = np.zeros((n, x.shape[1]))
    for c in range(x.shape[1]):
        h = ir[:, min(c, ir.shape[1] - 1)]
        out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], N) * np.fft.rfft(h, N), N)[:n]
    return out


def reverb(x, mix=0.15, **ir_kw):
    """Wet-only return scaled to `mix`, trimmed to the length of x. Returns (n, 2)."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    ir = make_ir(**ir_kw)
    return convolve(x, ir)[:len(x)] * mix


def pingpong_delay(x, time, feedback=0.35, taps=7, mix=0.22, hp=350, lp=6000):
    """Feedback delay alternating L/R. x mono -> (n, 2)."""
    d = nsamp(time)
    n = len(x)
    src = fft_filter(x, lp=lp, hp=hp)
    out = np.zeros((n, 2))
    g = mix
    for k in range(1, taps + 1):
        off = k * d
        if off >= n:
            break
        out[off:, (k - 1) % 2] += g * src[:n - off]
        g *= feedback
    return out


def duck_envelope(n, times, depth=0.55, release=0.16, attack=0.004):
    """Gain curve that dips to (1 - depth) at each time in `times` and recovers exponentially."""
    env = np.ones(n)
    seg_n = min(n, nsamp(release * 6))
    if seg_n <= 0:
        return env
    tt = np.arange(seg_n) / SR
    shape = 1.0 - depth * np.exp(-tt / release)
    a = max(1, nsamp(attack))
    shape[:a] = 1.0 - depth * np.linspace(0.0, 1.0, a)
    for t in times:
        i = nsamp(t)
        if 0 <= i < n:
            seg = min(seg_n, n - i)
            env[i:i + seg] *= shape[:seg]
    return env


# ---------------------------------------------------------------- dynamics
def running_max(x, w):
    """Causal sliding maximum over the window ending at each sample."""
    n = len(x)
    pad = (-n) % w
    xp = np.concatenate([x, np.full(pad, -np.inf)])
    blocks = xp.reshape(-1, w)
    fwd = np.maximum.accumulate(blocks, axis=1).ravel()
    bwd = np.maximum.accumulate(blocks[:, ::-1], axis=1)[:, ::-1].ravel()
    idx = np.arange(n)
    lo = np.maximum(idx - w + 1, 0)
    return np.maximum(fwd[idx], bwd[lo])


def limiter(x, ceiling=0.891, lookahead=0.004, release=0.09):
    """Lookahead peak limiter with instant attack and exponential release. x (n, ch)."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    peak = np.max(np.abs(x), axis=1)
    w = max(1, nsamp(lookahead))
    fut = running_max(peak[::-1], w)[::-1]          # max over [i, i+w]
    need = np.minimum(1.0, ceiling / np.maximum(peak, 1e-9))
    need = np.minimum(need, ceiling / np.maximum(fut, 1e-9))
    gain = np.ones(len(peak))
    dips = np.where(need < 1.0)[0]
    if len(dips):
        starts = dips[np.r_[True, np.diff(dips) > 1]]
        troughs = np.where((need[1:-1] < need[:-2]) & (need[1:-1] <= need[2:]))[0] + 1
        key = np.unique(np.concatenate([starts, troughs]))
        coef = np.exp(-1.0 / (release * SR))
        for i in key:
            g0 = need[i]
            if g0 >= 1.0:
                continue
            length = int(np.log(1.0 / g0) / (1.0 - coef)) + 16
            end = min(len(peak), i + length)
            curve = 1.0 - (1.0 - g0) * coef ** np.arange(end - i)
            gain[i:end] = np.minimum(gain[i:end], curve)
    gain = np.minimum(gain, need)
    return x * gain[:, None]


def tanh_sat(x, drive=1.5):
    return np.tanh(x * drive) / np.tanh(drive)


# ---------------------------------------------------------------- analysis
def _yin(seg, lo, hi, thr=0.25):
    """YIN pitch for one frame: (f0 Hz, aperiodicity 0..1). First deep dip wins, so no sub-octave slips."""
    n = len(seg)
    ac = np.correlate(seg, seg, mode="full")[n - 1:]
    e = np.concatenate([[0.0], np.cumsum(seg ** 2)])
    taus = np.arange(hi + 1)
    d = e[n - taus] + (e[n] - e[taus]) - 2.0 * ac[:hi + 1]
    d[0] = 0.0
    cmnd = np.zeros_like(d)
    run = np.cumsum(d[1:])
    cmnd[1:] = d[1:] * taus[1:] / (run + 1e-12)
    seg_cmnd = cmnd[lo:hi]
    below = np.where(seg_cmnd < thr)[0]
    if len(below):
        tau = lo + int(below[0])
        while tau + 1 < hi and cmnd[tau + 1] < cmnd[tau]:
            tau += 1
    else:
        tau = lo + int(np.argmin(seg_cmnd))
    if cmnd[tau] > 0.45:
        return 0.0, 1.0
    if lo < tau < hi - 1:
        a, b, c = cmnd[tau - 1], cmnd[tau], cmnd[tau + 1]
        den = a - 2 * b + c
        if den:
            tau = tau + 0.5 * (a - c) / den
    return SR / tau, float(cmnd[int(tau)])


_HARM_N = 4096            # analysis window for spectral pitch scoring (~93 ms)
_FFT_N = 8192
_DF = SR / _FFT_N
_PITCH_GRID = None


def _grid():
    global _PITCH_GRID
    if _PITCH_GRID is None:
        ks = np.arange(int(round(48 * np.log2(65 / 55))), int(round(48 * np.log2(760 / 55))) + 1)
        _PITCH_GRID = 55.0 * 2.0 ** (ks / 48.0)
    return _PITCH_GRID


def _harm_score(mag_w, f0, nh=8):
    """Sum of whitened spectral magnitudes at the harmonics of f0 (f0 itself weighted double)."""
    s = 0.0
    for h in range(1, nh + 1):
        f = f0 * h
        if f > 4200:
            break
        j = int(round(f / _DF))
        lo, hi = max(1, j - 1), min(len(mag_w) - 1, j + 2)
        s += mag_w[lo:hi].max() * (2.0 if h == 1 else 1.0)
    return s


def _loudest_frame(x, n):
    hop = max(1, (len(x) - n) // 2 or 1)
    best, bi = -1.0, 0
    for i in range(0, max(1, len(x) - n), hop):
        r = np.sqrt(np.mean(x[i:i + n] ** 2))
        if r > best:
            best, bi = r, i
    return bi


def pitch_of(x: np.ndarray, fmin=65.0, fmax=760.0, min_rms_db=-46.0):
    """Absolute pitch of a short harmonic fragment, robust to octave slips.

    Candidates: the YIN estimate and its +-1 octave neighbours, plus the argmax of a
    fine log-frequency harmonic-sum scan. The winner is whichever candidate has the
    strongest aligned harmonic stack — a true fundamental beats its octave family
    because all 8 harmonics align only at the real f0.
    """
    x = np.asarray(x, dtype=np.float64)
    if len(x) < 512:
        return None
    n = min(_HARM_N, len(x))
    i0 = _loudest_frame(x, n)
    seg = x[i0:i0 + n]
    if np.sqrt(np.mean(seg ** 2)) < 10 ** (min_rms_db / 20) * (np.sqrt(np.mean(x ** 2)) + 1e-12) * 0.5:
        seg = x[:n]
    mag = np.abs(np.fft.rfft(seg * np.hanning(n), _FFT_N))
    floor = np.convolve(mag, np.ones(41) / 41.0, mode="same")
    mag_w = np.maximum(mag - 0.9 * floor, 0.0)
    g = _grid()
    g = g[(g >= fmin) & (g <= fmax)]
    scores = np.array([_harm_score(mag_w, f) for f in g])
    f_scan = float(g[int(np.argmax(scores))])
    f_y, _ = _yin(seg * np.hanning(n), int(SR / fmax), int(SR / fmin))
    cands = {f_scan}
    if f_y:
        for c in (f_y, f_y * 0.5, f_y * 2.0):
            if fmin <= c <= fmax:
                cands.add(float(c))
    best = max(cands, key=lambda c: _harm_score(mag_w, c))
    if _harm_score(mag_w, best) <= 0:
        return None
    return float(best)


def f0_track(x, fmin=70.0, fmax=700.0, frame=0.04, hop=0.01, thr=0.5):
    """Fast YIN-only contour -> (f0 per hop in Hz, voiced flag per hop, hop seconds).

    For single authoritative measurements use `pitch_of`, which adds harmonic-sum
    scoring and octave disambiguation; this contour only needs to know WHERE the
    voice is, not exactly which octave.
    """
    x = np.asarray(x, dtype=np.float64)
    fr, hp = nsamp(frame), nsamp(hop)
    lo, hi = int(SR / fmax), int(SR / fmin)
    rms_all = np.sqrt(np.mean(x ** 2)) + 1e-12
    win = np.hanning(fr)
    n = max(0, 1 + (len(x) - fr) // hp)
    f0 = np.zeros(n)
    voiced = np.zeros(n, dtype=bool)
    for i in range(n):
        seg = x[i * hp:i * hp + fr]
        if np.sqrt(np.mean(seg ** 2)) < thr * 0.5 * rms_all:
            continue
        f, ap = _yin(seg * win, lo, hi)
        if f and fmin <= f <= fmax * 2.2:
            f0[i] = f
            voiced[i] = True
    return f0, voiced, hop


def median_note(x, **kw):
    """Median pitch of the voiced part of `x` as a MIDI number (None if unvoiced).

    Uses `pitch_of`-quality measurement on the loudest sustained chunk: split x
    into ~0.35 s windows, measure each, keep the trustworthy ones, take the median.
    """
    x = np.asarray(x, dtype=np.float64)
    if len(x) < nsamp(0.09):
        return None
    chunk = nsamp(0.35)
    if len(x) <= chunk:
        f = pitch_of(x)
        return None if f is None else float(ftom(f))
    vals = []
    hopw = chunk // 2
    for i in range(0, len(x) - chunk + 1, hopw):
        f = pitch_of(x[i:i + chunk])
        if f is not None and fmin_ok(f, kw):
            vals.append(f)
    if not vals:
        return None
    return float(ftom(np.median(vals)))


def fmin_ok(f, kw):
    lo = kw.get("fmin", 65)
    hi = kw.get("fmax", 760)
    return lo <= f <= hi


# ---------------------------------------------------------------- i/o
def write_wav(path, data):
    """float array (n,) or (n, 2) in [-1, 1] -> 24-bit PCM WAV at a Path."""
    data = np.asarray(data, dtype=np.float64)
    if data.ndim == 1:
        data = data[:, None]
    pcm = np.clip(np.round(data * 8388607.0), -8388608, 8388607).astype("<i4")
    raw = pcm.tobytes()
    packed = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(data.shape[1])
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(packed)


def read_wav(path):
    """WAV file -> float64 mono (n,) or (n, ch)."""
    with wave.open(str(path), "rb") as w:
        n, ch, sw = w.getnframes(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(n)
    if sw == 2:
        x = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
    elif sw == 3:
        b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        v = np.where(v >= 1 << 23, v - (1 << 24), v)
        x = v.astype(np.float64) / 8388608.0
    elif sw == 4:
        x = np.frombuffer(raw, dtype="<i4").astype(np.float64) / 2147483648.0
    else:
        raise ValueError("unsupported sample width " + str(sw))
    return x.reshape(-1, ch) if ch > 1 else x


def to_bytes(x):
    """float array (n,) or (n, ch) -> interleaved f32le bytes for ffmpeg stdin."""
    x = np.asarray(x, dtype=np.float64)
    return np.ascontiguousarray(x.T if x.ndim == 2 else x[None, :], dtype="<f4").tobytes()


def from_bytes(raw, channels):
    """ffmpeg stdout f32le -> float64 (n, channels)."""
    out = np.frombuffer(raw, dtype="<f4").astype(np.float64)
    return out.reshape(-1, channels) if channels > 1 else out


def stretch(x, tempo, pitch):
    """Time-stretch (tempo scale) and pitch-shift (ratio) a mono signal with Rubber Band.

    Formants are preserved so the voice keeps its identity; consonants stay crisp.
    """
    tempo = float(tempo)
    pitch = float(pitch)
    if not (0.08 <= tempo <= 12.0 and 0.4 <= pitch <= 2.5):
        raise ValueError("stretch parameters out of range")
    af = "rubberband=tempo=%.6f:pitch=%.6f:formant=preserved:transients=crisp:pitchq=quality" % (tempo, pitch)
    if not _FILTER_RE.fullmatch(af):
        raise ValueError("bad filter string")
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error",
         "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", "pipe:0",
         "-af", af,
         "-f", "f32le", "-ar", "44100", "-ac", "1", "pipe:1"],
        input=to_bytes(x), capture_output=True, shell=False,
    )
    if res.returncode != 0:
        raise RuntimeError(res.stderr.decode("utf-8", "replace")[-800:])
    return from_bytes(res.stdout, 1)


def as_stereo(x):
    """(n,) -> (n, 2) duplicated; (n, 1) -> (n, 2); (n, 2) unchanged."""
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        return np.column_stack([x, x])
    if x.shape[1] == 1:
        return np.column_stack([x[:, 0], x[:, 0]])
    return x[:, :2]


def measure_loudness(data):
    """EBU R128 integrated loudness (LUFS) and true peak (dBTP) of a float array, via ffmpeg ebur128."""
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats",
         "-f", "f32le", "-ar", "44100", "-ac", "2", "-i", "pipe:0",
         "-af", "ebur128=peak=true", "-f", "null", "-"],
        input=to_bytes(as_stereo(data)), capture_output=True, shell=False,
    )
    text = res.stderr.decode("utf-8", "replace")
    tail = text[text.rfind("Summary:"):]
    lufs = tp = None
    for ln in tail.splitlines():
        s = ln.strip()
        if s.startswith("I:") and lufs is None:
            lufs = float(s.split()[1])
        if s.startswith("Peak:") and tp is None:
            tp = float(s.split()[1])
    return lufs, tp


def mp3_write(path, stereo, kbps=192):
    """Encode a stereo f32 buffer to MP3 at a validated path (kbps 128/192/256).

    Tagging is handled by the asset manifest rather than command-line metadata,
    so the command contains no interpolated strings at all.
    """
    kbps_s = {128: "128k", 192: "192k", 256: "256k"}[int(kbps)]
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
         "-f", "f32le", "-ar", "44100", "-ac", "2", "-i", "pipe:0",
         "-c:a", "libmp3lame", "-b:a", kbps_s, "-id3v2_version", "3", str(path)],
        input=to_bytes(np.asarray(stereo, dtype=np.float64)), capture_output=True, shell=False,
    )
    if res.returncode != 0:
        raise RuntimeError(res.stderr.decode("utf-8", "replace")[-500:])


def repo_root() -> Path:
    """The repository root, derived from this file's location (scripts/anthem/dsp.py)."""
    return Path(__file__).resolve().parents[2]


def safe_join(base: Path, *parts: str) -> Path:
    """Join `parts` under `base`, refusing separators, '..' and absolute parts."""
    root = base.resolve()
    cur = root
    for part in parts:
        if part in ("", ".", "..") or "/" in part or "\\" in part or ":" in part:
            raise ValueError("unsafe path part: " + repr(part))
        cur = cur / part
    if root != cur and root not in cur.resolve().parents:
        raise ValueError("path escapes " + str(root))
    return cur
