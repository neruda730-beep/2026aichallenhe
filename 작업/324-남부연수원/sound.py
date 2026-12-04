"""영상의 큐(cues.json)에 맞춰 소리를 합성합니다. 외부 음원 없이 numpy 만 씁니다.

사용법: python3 sound.py cues.json sound.wav
"""
import json
import sys
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(2046)


def env_ad(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / max(decay, 1e-4))


def place(buf, sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= buf.shape[0] or i + len(sig) <= 0:
        return
    sig = sig[: buf.shape[0] - i] * gain
    left, right = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    buf[i:i + len(sig), 0] += sig * left
    buf[i:i + len(sig), 1] += sig * right


def sine(freq, dur, phase=0.0):
    t = np.arange(int(dur * SR)) / SR
    if np.isscalar(freq):
        return np.sin(2 * np.pi * freq * t + phase)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR + phase)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def main(cues_path, out_path):
    cues = json.load(open(cues_path, encoding='utf-8'))
    dur = cues['duration']
    n = int(dur * SR)
    out = np.zeros((n, 2))
    t = np.arange(n) / SR
    ed = cues.get('style') == 'editorial'   # Neo-Brutalist Editorial 판: 잡음 대신 비트와 '딱' 소리

    # 1) 잡음(화면 잡음 세기를 그대로 따라감)
    nz = cues['noise']
    nenv = np.interp(t, np.arange(len(nz)) / cues['noiseRate'], nz)
    white = rng.standard_normal((n, 2))
    hiss = white - 0.85 * np.roll(white, 1, axis=0)       # 고역 위주 쉭 소리
    out += hiss * (nenv[:, None] ** 1.3) * (0.0 if ed else 0.22)

    # 2) 바탕 드론 (A 단조 느낌 → 기관명에서 A 장조로 풀림)
    off = cues['powerOff']
    fade_in = np.clip((t - 0.3) / 3.0, 0, 1)
    live = np.where(t < off, 1.0, np.clip(1 - (t - off) / 0.5, 0, 1))
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t)
    drone = (np.sin(2 * np.pi * 55 * t) * 0.5 + np.sin(2 * np.pi * 110.4 * t) * 0.32
             + np.sin(2 * np.pi * 164.6 * t) * 0.18 + np.sin(2 * np.pi * 130.8 * t) * 0.14)
    rise = np.clip((t - 22.6) / 2.0, 0, 1)
    drone += rise * (np.sin(2 * np.pi * 220.3 * t) * 0.12 + np.sin(2 * np.pi * 329.4 * t) * 0.07)
    major = np.clip((t - 31.2) / 1.5, 0, 1)
    drone = drone * (1 - 0.6 * major) + major * (
        np.sin(2 * np.pi * 110 * t) * 0.35 + np.sin(2 * np.pi * 138.6 * t) * 0.25
        + np.sin(2 * np.pi * 164.8 * t) * 0.22 + np.sin(2 * np.pi * 277.2 * t) * 0.12
        + np.sin(2 * np.pi * 440 * t) * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * t)))
    d = drone * fade_in * live * lfo * (0.09 if ed else 0.16)
    out[:, 0] += d
    out[:, 1] += np.roll(d, 240)  # 살짝 넓게

    # 3) 타자 소리
    for i, tt in enumerate(cues['ticks']):
        m = int(0.025 * SR)
        click = rng.standard_normal(m) * env_ad(m, 0.0004, 0.004)
        click += sine(2400 + 900 * rng.random(), 0.025) * env_ad(m, 0.0005, 0.006) * 0.6
        place(out, click, tt, 0.22, pan=rng.uniform(-0.3, 0.3))

    # 4) 해독 중 데이터 재잘거림
    for a, b in cues['decodes']:
        tt = a
        while tt < b:
            f = rng.uniform(1200, 3600)
            s = np.sign(sine(f, 0.022)) * env_ad(int(0.022 * SR), 0.001, 0.01)
            place(out, s, tt, 0.035, pan=rng.uniform(-0.6, 0.6))
            tt += rng.uniform(0.025, 0.045)

    # 5) 장면 시작 '삐삑'
    for tt in cues['beeps']:
        for k in range(2):
            place(out, sine(1650, 0.07) * env_ad(int(0.07 * SR), 0.002, 0.03), tt + k * 0.11, 0.13)

    # 6) 시간축 동기화 상승음
    a, b = cues['progress']
    m = int((b - a) * SR)
    freq = 300 * (4 ** (np.arange(m) / m))
    freq = np.floor(freq / 25) * 25  # 계단식
    place(out, np.sign(sine(freq, b - a)) * 0.4 * np.minimum(1, np.arange(m) / (0.2 * SR)), a, 0.05)
    place(out, sine(1320, 0.35) * env_ad(int(0.35 * SR), 0.002, 0.12), b + 0.03, 0.14)

    # 7) 신호 약화 경보
    a, b = cues['warn']
    k = 0
    while a + k * 0.5 < b:
        place(out, np.sign(sine(880, 0.25)) * env_ad(int(0.25 * SR), 0.003, 0.2), a + k * 0.5, 0.06)
        k += 1

    # 8) 좌표 고정: 점점 빨라지는 핑 → 고정음
    a, lock = cues['lock']
    tt, gap = a, 0.32
    while tt < lock - 0.05:
        place(out, sine(1150, 0.05) * env_ad(int(0.05 * SR), 0.001, 0.02), tt, 0.1)
        tt += gap
        gap = max(0.06, gap * 0.82)
    place(out, sine(1150, 0.5) * env_ad(int(0.5 * SR), 0.002, 0.25), lock, 0.16)
    place(out, sine(1725, 0.5) * env_ad(int(0.5 * SR), 0.002, 0.25), lock, 0.08)

    # 9) 글리치 지직 (에디토리얼: 종이 넘기듯 '딱' + 쉭)
    if ed:
        m = int(0.12 * SR)
        snap = rng.standard_normal(m)
        snap = (snap - lowpass(snap, 2500)) * env_ad(m, 0.0005, 0.018)
        snap[:40] += np.linspace(1, 0, 40) * 2.5
        whoosh_m = int(0.34 * SR)
        wh = rng.standard_normal(whoosh_m)
        wh = (wh - lowpass(wh, 900)) * np.sin(np.linspace(0, np.pi, whoosh_m)) ** 2
        for gt, gd, ga in cues['glitches']:
            if gd >= 0.25:
                place(out, wh, gt, 0.25 * ga, pan=rng.uniform(-0.4, 0.4))
            place(out, snap, gt + (0.17 if gd >= 0.25 else 0), 0.3 * ga, pan=rng.uniform(-0.3, 0.3))
    for gt, gd, ga in ([] if ed else cues['glitches']):
        m = int(gd * SR)
        if m < 10:
            continue
        f = rng.uniform(60, 220)
        buzz = np.sign(sine(f, gd)) * 0.5 + rng.standard_normal(m) * 0.5
        hold = max(1, int(SR / rng.uniform(800, 3000)))  # 비트크러시
        buzz = np.repeat(buzz[::hold], hold)[:m]
        place(out, buzz * np.linspace(1, 0.2, m), gt, 0.16 * ga, pan=rng.uniform(-0.5, 0.5))

    # 10) 임팩트(서브 붐) + 기관명 앞 역방향 쉭
    for tt in cues['impacts']:
        m = int(1.6 * SR)
        f = 32 + 40 * np.exp(-np.arange(m) / (0.08 * SR))
        boom = sine(f, 1.6) * env_ad(m, 0.003, 0.55)
        thump = lowpass(rng.standard_normal(int(0.25 * SR)), 900) * env_ad(int(0.25 * SR), 0.001, 0.05)
        place(out, boom, tt, 0.55)
        place(out, thump * 3, tt, 0.3)
    m = int(1.3 * SR)
    sweep = rng.standard_normal(m) * (np.arange(m) / m) ** 2.5
    sweep = sweep - lowpass(sweep, 1500)
    place(out, sweep, 31.3 - 1.3, 0.35)

    # 10b) 비트 (에디토리얼)
    if ed and cues.get('beat'):
        bt = cues['beat']
        spb = 60 / bt['bpm']
        km = int(0.3 * SR)
        kick = sine(45 + 90 * np.exp(-np.arange(km) / (0.03 * SR)), 0.3) * env_ad(km, 0.002, 0.12)
        hm = int(0.05 * SR)
        hat = rng.standard_normal(hm)
        hat = (hat - lowpass(hat, 6000)) * env_ad(hm, 0.0005, 0.012)
        cm = int(0.15 * SR)
        clap = rng.standard_normal(cm)
        clap = (lowpass(clap, 3000) - lowpass(clap, 900)) * env_ad(cm, 0.001, 0.05)
        i = 0
        while bt['start'] + i * spb < bt['end'] - 0.05:
            bt_t = bt['start'] + i * spb
            if not any(a <= bt_t < b for a, b in bt.get('mutes', [])):
                place(out, kick, bt_t, 0.55)
                place(out, hat, bt_t + spb / 2, 0.12, pan=0.3)
                if i % 2 == 1:
                    place(out, clap * 3, bt_t, 0.18, pan=-0.1)
            i += 1

    # 11) 켜짐 / 꺼짐
    if ed:
        out[t >= off + 0.9] *= 0
        out = np.tanh(out * 1.4)
        out *= 0.89 / max(1e-9, np.abs(out).max())
        return write(out, out_path, dur)
    m = int(0.35 * SR)
    place(out, sine(np.linspace(120, 3000, m), 0.35) * np.linspace(0, 1, m) ** 2, 0.0, 0.06)
    m = int(0.65 * SR)
    place(out, sine(60 + 2400 * np.exp(-np.arange(m) / (0.12 * SR)), 0.65) * env_ad(m, 0.002, 0.3), off, 0.2)
    place(out, rng.standard_normal(int(0.03 * SR)) * env_ad(int(0.03 * SR), 0.0005, 0.006), off + 0.6, 0.4)

    # 마무리: 부드러운 리미터, -1 dBFS
    out[t >= off + 0.75] *= 0
    out = np.tanh(out * 1.4)
    out *= 0.89 / max(1e-9, np.abs(out).max())
    return write(out, out_path, dur)


def write(out, out_path, dur):
    pcm = (out * 32767).astype('<i2')
    with wave.open(out_path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'소리 저장: {out_path} ({dur:.1f}s)')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
