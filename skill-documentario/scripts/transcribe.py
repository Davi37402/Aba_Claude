#!/usr/bin/env python3
"""Transcreve a narração com marcação de tempo por palavra (faster-whisper).

Uso: python3 transcribe.py narracao.wav palavras.json [--model small] [--lang es]
Instalar: pip install faster-whisper
Saída: {"lang": "es", "words": [[inicio, fim, "palavra"], ...], "segments": [...]}
"""
import sys, json, subprocess, numpy as np
from faster_whisper import WhisperModel

def load(path):
    # decodifica com ffmpeg para mono 16 kHz (evita incompatibilidades do PyAV)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

def main():
    a = sys.argv
    model = a[a.index("--model") + 1] if "--model" in a else "small"
    lang = a[a.index("--lang") + 1] if "--lang" in a else None
    m = WhisperModel(model, device="cpu", compute_type="int8")
    segs, info = m.transcribe(load(a[1]), language=lang, word_timestamps=True, vad_filter=True)
    words, out = [], []
    for s in segs:
        out.append({"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()})
        words += [[round(w.start, 2), round(w.end, 2), w.word.strip()] for w in s.words]
    json.dump({"lang": info.language, "words": words, "segments": out}, open(a[2], "w"), ensure_ascii=False, indent=0)
    print(f"{len(words)} palavras, idioma {info.language}, {out[-1]['end'] if out else 0:.1f}s")

if __name__ == "__main__":
    main()
