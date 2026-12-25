"""Cuts the recordings to size for the game: python3 tools/build_sounds.py FOLDER

FOLDER holds the originals, each in a folder named after its item (ITEM/file, the addresses are in sounds/CREDITS.md).
Needs ffmpeg and numpy. Writes sounds/*.mp3, mono. js/recordings.js plays them: the names and times below must match it.
"""
import subprocess, sys
from pathlib import Path
import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / 'sounds'
LEAD = .15      # a loop has this much of its end before it and of its beginning after it, because MP3 pads both ends
WATER1, WATER2, TAPE = 'Red_Library_Water_1/', 'Red_Library_Water_2/', 'GOLD_TAPE_53_54_Water/'
REEL = 'Red_Library_Machines_2/R18-19-Fishing Reel Spins.wav'
ROCKS = 'aporee_24924_28918/12140612binaural2496.mp3'
WAVES = 'aporee_24922_28916/10140611binaural2496.mp3'
ROD = 'aporee_61394_70611/castingrod.mp3'
SWISH = 'Micro Pack - Organic Wooshes/'

# name: (original, from second, how long, fade at the end, cut below this many Hz, kbit/s)
SHOTS = {
    'splash1': (WATER1 + 'R23-09-Water Splashes.wav', 2.10, 1.45, .5, 60, 56),
    'splash2': (WATER2 + 'R27-11-Water Splash Into and Out of Tub..wav', 4.08, 1.25, .3, 60, 56),
    'splash3': (WATER2 + 'R27-11-Water Splash Into and Out of Tub..wav', 31.85, 1.5, .5, 60, 56),
    'big1': (WATER2 + 'R23-45-Jumping Into Water.wav', 1.03, 2.1, 1.1, 40, 56),
    'big2': (WATER2 + 'R23-45-Jumping Into Water.wav', 4.64, 1.75, 1.0, 40, 56),
    'big3': (WATER2 + 'R23-45-Jumping Into Water.wav', 7.06, 1.15, .6, 40, 56),
    'plop1': (ROD, 88.965, .7, .4, 380, 64),
    'plop2': (ROCKS, 8.37, .6, .25, 180, 64),
    'plop3': (ROCKS, 79.89, .5, .2, 180, 64),
    'plop4': (TAPE + 'G54-04-Pier Lap.wav', 174.76, .42, .25, 90, 56),
    'slurp1': (ROCKS, 84.34, .8, .25, 180, 56),
    'slurp2': (ROCKS, 39.70, 1.15, .3, 180, 56),
    'slurp3': (ROCKS, 80.10, .62, .2, 180, 56),
    'gull1': ('aporee_72526_84684/202605281937Hastingsbeach.mp3', 257.75, 2.95, .3, 600, 48),
    'gull2': ('aporee_72526_84684/202605281937Hastingsbeach.mp3', 213.8, 2.3, .3, 600, 48),
    'oyster1': ('aporee_41244_47060/Aporee170514002Flyingoystercatcher.mp3', 102.1, 4.4, .4, 1500, 48),
    'oyster2': ('aporee_41244_47060/Aporee170514002Flyingoystercatcher.mp3', 26.9, 3.0, .4, 1500, 48),
    'swish1': (SWISH + 'Swish 2.wav', 0, .5, .15, 80, 56),
    'swish2': (SWISH + 'Gentle Swish.wav', 0, .49, .1, 80, 56),
    'snap': ('Red_Library_Foley_Props_3/R25-13-Pluck Rubber Band.wav', 2.93, .35, .15, 60, 56),
}


def load(root, name, start=0, length=None, extra=''):
    cut = (['-ss', str(start)] if start else []) + (['-t', str(length)] if length else [])
    raw = subprocess.run(['ffmpeg', '-v', 'error', *cut, '-i', str(root / name), '-ac', '1', *(['-af', extra] if extra else []), '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def save(name, x, kbit, peak=.8):
    x = x / np.abs(x).max() * peak
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', f'{kbit}k', '-map_metadata', '-1', '-write_xing', '1', str(OUT / f'{name}.mp3')],
                   input=x.astype(np.float32).tobytes(), check=True)


def shot(root, name, start, length, fade, low):
    # some air before it, so that the filter has settled and knows the background it is taking away
    early = min(start, .5)
    x = load(root, name, start - early, length + early, f'highpass=f={low}:poles=2,highpass=f={low}:poles=2,afftdn=nr=10:nf=-45:tn=1')[int(early * RATE):]
    n, m = int(.004 * RATE), int(fade * RATE)
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return x


def loud(x):
    """its loudest tenth of a second"""
    n = RATE // 10; e = np.r_[0, np.cumsum(x ** 2)]
    return np.sqrt((e[n:] - e[:-n]).max() / n)


def join(parts, over):
    """one after another, each moved a little so that the waves meet"""
    out = parts[0]
    n = int(over * RATE); ramp = np.linspace(0, 1, n)
    for p in parts[1:]:
        end = out[-n:]; lag = max(range(0, int(.012 * RATE)), key=lambda k: float(np.dot(end, p[k:k + n])))
        p = p[lag:]
        out = np.r_[out[:-n], end * np.sqrt(1 - ramp) + p[:n] * np.sqrt(ramp), p[n:]]
    return out


def wrap(x, over):
    """a loop: the end melts into the beginning, then the spare at both ends"""
    n = int(over * RATE); ramp = np.linspace(0, 1, n); end = x[-n:]
    x = np.r_[end * np.sqrt(1 - ramp) + x[:n] * np.sqrt(ramp), x[n:-n]]
    k = int(LEAD * RATE)
    return np.r_[x[-k:], x, x[:k]], len(x) / RATE


def clicks(x, count=8):
    """single clicks of the reel, those with most room after them, .1 s apart"""
    e = np.convolve(np.diff(x, 2, prepend=[0, 0]) ** 2, np.ones(44) / 44, 'same')
    at, i = [], 0
    loud = np.percentile(e, 99.5) * .12
    while i < len(e) - 500:
        if e[i] > loud:
            at.append(i); i += 260
        else:
            i += 1
    at = np.array(at); gap = np.diff(np.r_[at, len(x)])
    best = sorted(at[np.argsort(-np.minimum(gap, 1500))][:count])
    out = np.zeros(int((count * .1 + .05) * RATE))
    for k, a in enumerate(best):
        room = int(min(gap[list(at).index(a)] - 60, .03 * RATE)); c = x[a - 40:a + room].copy()
        c[:20] *= np.linspace(0, 1, 20); c *= np.r_[np.ones(len(c) // 2), np.linspace(1, 0, len(c) - len(c) // 2) ** 2]
        s = int((.02 + k * .1) * RATE); out[s:s + len(c)] = c / np.abs(c).max()
    print('clicks at', np.round(best / np.float64(RATE), 3), 'room ms', [int(gap[list(at).index(a)] / 44.1) for a in best])
    return out


def main():
    root = Path(sys.argv[1]); OUT.mkdir(exist_ok=True)
    cut = {name: shot(root, *spec[:5]) for name, spec in SHOTS.items()}
    for name, x in cut.items():         # as loud as the quietest of its kind can be made
        kin = [y for n, y in cut.items() if n.rstrip('1234') == name.rstrip('1234')]
        save(name, x, SHOTS[name][5], .85 * loud(x / np.abs(x).max()) ** -1 * min(loud(y / np.abs(y).max()) for y in kin))
    reel = load(root, REEL, extra='highpass=f=250')
    save('clicks', clicks(reel), 64)
    # the reel spinning with its clicker on: its four steadiest stretches, evened out, end to end
    parts = [reel[int(a * RATE):int(b * RATE)] for a, b in ((.62, 1.13), (2.62, 3.02), (3.66, 4.05), (5.25, 5.62))]
    x, long = wrap(join([p / np.sqrt((p ** 2).mean()) for p in parts], .008), .008)
    save('drag', x, 64); print('drag loop', round(long, 4))
    x = load(root, WAVES, 29.5, 16.0, 'highpass=f=90'); top = np.percentile(np.abs(x), 99.99)       # one drop right on the microphone is far louder than the rest
    x, long = wrap(np.clip(x, -top, top), 1.2)
    save('lap', x, 48); print('lap loop', round(long, 4))
    print(sum(f.stat().st_size for f in OUT.glob('*.mp3')) // 1000, 'KB in all')


main()
