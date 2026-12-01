#!/usr/bin/env python3
"""Monta o project.js que o motor lê, sincronizando as cenas com a narração.

Uso: python3 build_project.py cenas.json palavras.json saida/project.js

Em cenas.json, os tempos podem ser escritos como PALAVRAS-GATILHO do roteiro em vez de segundos:
  "start": "el frío"     → a cena começa quando essa(s) palavra(s) são faladas (procura depois da cena anterior)
  "at": "nevera"         → item/pino/barra aparece quando "nevera" é falada
  "strike": "+0.6"       → risca 0,6 s depois do próprio item aparecer
  "at": 1.5              → número = segundos a partir do início da cena
Mapas: "map": "arquivo.json" gerado por make_map.mjs (fica embutido no project.js).
"""
import json, sys, os, re, unicodedata

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9ñ ]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))

class Words:
    def __init__(self, words):
        self.w = words; self.n = [norm(x[2]) for x in words]
    def find(self, cue, after=0.0, scope_end=None):
        toks = norm(cue).split()
        for i in range(len(self.n) - len(toks) + 1):
            if self.w[i][0] < after - 0.05: continue
            if scope_end is not None and self.w[i][0] > scope_end: break
            if all(self.n[i + k].startswith(t) if k == len(toks) - 1 else self.n[i + k] == t for k, t in enumerate(toks)):
                return self.w[i][0]
        raise SystemExit(f"Palavra-gatilho não encontrada: '{cue}' (depois de {after:.2f}s). Confira a transcrição.")

def main():
    cfg = json.load(open(sys.argv[1])); W = Words(json.load(open(sys.argv[2]))["words"]); out = sys.argv[3]
    lead = cfg.get("lead", 0.12)          # corta um pouco antes da palavra (ritmo da referência)
    scenes, prev = [], 0.0
    for s in cfg["scenes"]:
        st = s.get("start", 0)
        st = max(0.0, W.find(st, prev) - lead) if isinstance(st, str) else float(st)
        s["start"] = round(st, 3); prev = st + 0.2; scenes.append(s)
    duration = cfg.get("duration")
    audio = os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), cfg.get("audio", ""))
    if not duration and cfg.get("audio") and os.path.exists(audio):   # duração exata do áudio
        import subprocess
        duration = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
                                        capture_output=True, text=True).stdout.strip())
    duration = round(duration or W.w[-1][1] + 1.0, 3)
    def resolve(obj, s0, s1):
        """Converte 'at'/'strike' de palavras para segundos locais da cena."""
        if isinstance(obj, dict):
            for k in ("at", "strike", "until"):
                v = obj.get(k)
                if isinstance(v, str) and not v.startswith("+"):
                    obj[k] = round(W.find(v, s0 - 0.3, s1 + 1) - s0, 3)
            if isinstance(obj.get("strike"), str):
                obj["strike"] = round((obj.get("at") or 0) + float(obj["strike"]), 3)
            for k, v in obj.items():
                if k not in ("at", "strike", "until"): resolve(v, s0, s1)
        elif isinstance(obj, list):
            for v in obj: resolve(v, s0, s1)
    maps = {}
    for i, s in enumerate(scenes):
        s1 = scenes[i + 1]["start"] if i + 1 < len(scenes) else duration
        resolve(s, s["start"], s1)
        if s.get("type") == "map" and s["map"] not in maps:
            maps[s["map"]] = json.load(open(os.path.join(os.path.dirname(sys.argv[1]), s["map"])))
    for o in cfg.get("overlays", []):
        for k in ("start", "end"):
            if isinstance(o.get(k), str): o[k] = round(W.find(o[k], o.get("after", 0)), 3)
        if "dur" in o: o["end"] = round(o["start"] + o["dur"], 3)   # "start": "palavra", "dur": 5.4
    P = {k: v for k, v in cfg.items() if k not in ("scenes", "lead")}
    P.update({"duration": duration, "scenes": scenes, "maps": maps, "words": W.w})
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    open(out, "w").write("window.PROJECT = " + json.dumps(P, ensure_ascii=False) + ";\n")
    for s in scenes: print(f"{s['start']:7.2f}s  {s['type']:6}  {s.get('title') or s.get('kicker') or s.get('src') or s.get('tag') or ''}".replace("\n", " "))
    print(f"→ {out}  ({len(scenes)} cenas, {duration:.1f}s)")

if __name__ == "__main__":
    main()
