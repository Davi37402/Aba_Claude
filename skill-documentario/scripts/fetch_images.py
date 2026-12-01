#!/usr/bin/env python3
"""Busca e baixa imagens livres (domínio público / Creative Commons) para as cenas.

Fonte principal: Openverse (api.openverse.org), que indexa Wikimedia Commons, Flickr,
museus etc. Só traz licenças que permitem uso comercial e modificação (canal monetizado).
Reserva: API do Wikimedia Commons.

Uso:
  python3 fetch_images.py consultas.json pasta_saida [--n 3] [--fonte commons|cleveland|aic|openverse]

consultas.json = {"id_da_cena": "termo de busca em inglês", ...}
ou {"id": "File:Nome exato no Commons.jpg"} para baixar direto, sem busca.
Para cada cena baixa até N candidatas (id_1.jpg, id_2.jpg…) redimensionadas para 1920 px
e grava creditos.json (título, autor, licença, link) — use na descrição do vídeo.
"""
import json, sys, os, re, time, subprocess, urllib.parse, urllib.request, urllib.error

UA = "documentary-video-skill/1.0 (educational use)"

def get(url, tries=5):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or i == tries - 1: raise
            wait = min(int(e.headers.get("Retry-After") or 0) or 10 * (i + 1), 60)
            print(f"   (servidor pediu pausa de {wait}s)"); time.sleep(wait)
        except Exception:
            if i == tries - 1: raise
            time.sleep(4 * (i + 1))

def wm_candidates(url):
    """Wikimedia só aceita miniaturas em tamanhos padrão (w.wiki/GHai). Os tamanhos já em cache
    respondem na hora; os outros podem dar 429. Tentamos 1920 → 960 → 1280 → original."""
    m = re.match(r"https://upload\.wikimedia\.org/wikipedia/commons/(\w/\w\w)/([^/]+)$", url)
    if not m: return [url]
    name = m.group(2)
    thumb = name + (".jpg" if name.lower().endswith((".tif", ".tiff")) else "")
    return [f"https://upload.wikimedia.org/wikipedia/commons/thumb/{m.group(1)}/{name}/{w}px-{thumb}" for w in (1920, 960, 1280)] + [url]

def download(url):
    last = None
    for u in wm_candidates(url):
        try:
            return get(u, tries=1)
        except Exception as e:
            last = e; time.sleep(1.5)
    for u in wm_candidates(url):          # segunda rodada, agora com espera educada em caso de 429
        try:
            return get(u)
        except urllib.error.HTTPError as e:
            last = e
            if e.code == 400: continue    # tamanho maior que o original: tenta o próximo
    raise last

def openverse(q, n):
    params = {"q": q, "page_size": 20, "license_type": "commercial,modification", "mature": "false"}
    data = json.loads(get("https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(params)))
    out = []
    for r in data.get("results", []):
        if (r.get("width") or 0) < 1000: continue
        out.append({"title": r.get("title"), "url": r["url"], "page": r.get("foreign_landing_url"),
                    "artist": r.get("creator") or "", "license": f'{r.get("license","").upper()} {r.get("license_version") or ""}'.strip(),
                    "source": r.get("source")})
        if len(out) >= n: break
    return out

def commons(q, n):
    params = {"action": "query", "format": "json", "generator": "search", "gsrsearch": f"{q} filetype:bitmap",
              "gsrnamespace": 6, "gsrlimit": 20, "prop": "imageinfo", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": 1920}
    data = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)))
    pages = sorted(data.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        if ii.get("width", 0) < 1000: continue
        md = ii.get("extmetadata", {})
        clean = lambda k: re.sub("<[^>]+>", "", md.get(k, {}).get("value", "")).strip()
        out.append({"title": p["title"], "url": ii["url"], "page": ii.get("descriptionurl"),
                    "artist": clean("Artist")[:120], "license": clean("LicenseShortName"), "source": "wikimedia"})
        if len(out) >= n: break
    return out

def direct(q, n):
    """Consulta "File:Nome exato.jpg" → baixa direto do Wikimedia sem usar a API de busca
    (o endereço é calculado pelo md5 do nome). Útil quando a busca está limitando pedidos."""
    import hashlib
    name = q[5:].strip().replace(" ", "_")
    h = hashlib.md5(name.encode()).hexdigest()
    url = f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}"
    return [{"title": "File:" + name.replace("_", " "), "url": url, "page": f"https://commons.wikimedia.org/wiki/File:{urllib.parse.quote(name)}",
             "artist": "", "license": "ver página do arquivo", "source": "wikimedia"}]

def cleveland(q, n):
    """Cleveland Museum of Art Open Access (CC0, sem chave). Bom para manuscritos, pinturas e objetos."""
    params = {"q": q, "cc0": 1, "has_image": 1, "limit": 30}
    data = json.loads(get("https://openaccess-api.clevelandart.org/api/artworks/?" + urllib.parse.urlencode(params)))
    out = []
    for r in data.get("data", []):
        im = (r.get("images") or {}).get("print") or (r.get("images") or {}).get("web") or {}
        if not im.get("url") or int(im.get("width") or 0) < 1000: continue
        out.append({"title": f'{r.get("title")} ({r.get("creation_date") or ""})', "url": im["url"], "page": r.get("url"),
                    "artist": "; ".join(c.get("description", "") for c in (r.get("creators") or []))[:120], "license": "CC0", "source": "cleveland"})
        if len(out) >= n: break
    return out

def aic(q, n):
    """Art Institute of Chicago (domínio público, sem chave). Imagem via IIIF em 1686 px."""
    params = {"q": q, "query[term][is_public_domain]": "true", "limit": 40,
              "fields": "id,title,image_id,date_display,artist_display,thumbnail"}
    data = json.loads(get("https://api.artic.edu/api/v1/artworks/search?" + urllib.parse.urlencode(params)))
    out = []
    for r in data.get("data", []):
        th = r.get("thumbnail") or {}
        if not r.get("image_id") or max(th.get("width") or 0, th.get("height") or 0) < 1200: continue
        out.append({"title": f'{r.get("title")} ({r.get("date_display") or ""})',
                    "url": f'https://www.artic.edu/iiif/2/{r["image_id"]}/full/1686,/0/default.jpg',
                    "page": f'https://www.artic.edu/artworks/{r["id"]}', "artist": (r.get("artist_display") or "")[:120],
                    "license": "Dominio público (CC0)", "source": "aic"})
        if len(out) >= n: break
    return out

def save_resized(data, path):
    """Grava como JPG com no máx. 1920 px de largura (usa ffmpeg, já exigido pela skill)."""
    tmp = path + ".src"
    open(tmp, "wb").write(data)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-vf", "scale='min(1920,iw)':-2",
                    "-q:v", "3", "-frames:v", "1", path], check=True)
    os.remove(tmp)

def main():
    queries = json.load(open(sys.argv[1]))
    outdir = sys.argv[2]; n = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 3
    os.makedirs(outdir, exist_ok=True)
    # --fonte commons|openverse escolhe quem é consultado primeiro (útil quando uma delas limita os pedidos)
    first = sys.argv[sys.argv.index("--fonte") + 1] if "--fonte" in sys.argv else "openverse"
    order = {"commons": (commons, openverse), "cleveland": (cleveland,), "aic": (aic,), "openverse": (openverse, commons)}[first]
    cpath = os.path.join(outdir, "creditos.json")
    credits = json.load(open(cpath)) if os.path.exists(cpath) else {}
    for sid, q in queries.items():
        if all(os.path.exists(os.path.join(outdir, f"{sid}_{i}.jpg")) for i in range(1, n + 1)):
            print(f"{sid}: já baixado, pulando"); continue
        res = []
        for fn_search in ((direct,) if q.startswith("File:") else order):
            try:
                res = fn_search(q, n)
            except Exception as e:
                print(f"   [{fn_search.__name__} falhou] {e}")
            if res: break
        print(f"{sid}: {len(res)} resultado(s) para '{q}'", flush=True)
        for i, r in enumerate(res, 1):
            fn = f"{sid}_{i}.jpg"
            if os.path.exists(os.path.join(outdir, fn)) and fn in credits: continue
            try:
                save_resized(download(r["url"]), os.path.join(outdir, fn))
                credits[fn] = r
                print(f"   {fn}  {r['title'][:70]}  [{r['license']}]", flush=True)
            except Exception as e:
                print(f"   [erro download] {r['title'][:60]}: {e}", flush=True)
            time.sleep(1)
        json.dump(credits, open(cpath, "w"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
