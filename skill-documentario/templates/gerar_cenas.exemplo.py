#!/usr/bin/env python3
"""Gera o cenas.json do vídeo completo (19:32) — "La comida en la Inglaterra medieval".
As 26 primeiras cenas vêm do teste aprovado; o resto segue o roteiro completo."""
import json, sys, itertools

base = json.load(open(sys.argv[1]))          # cenas do teste aprovado
out = sys.argv[2]

# movimentos de câmera alternados (nunca dois iguais seguidos)
KB = itertools.cycle([
    {"from": [1.0, 0, 0], "to": [1.1, 0, -1]},      # zoom-in
    {"from": [1.14, 4, 0], "to": [1.14, -4, 0]},    # pan para a esquerda
    {"from": [1.16, 0, 1], "to": [1.03, 0, 0]},     # zoom-out (revela)
    {"from": [1.14, -4, 0], "to": [1.14, 4, 0]},    # pan para a direita
    {"from": [1.05, 0, 2], "to": [1.15, 0, 4]},     # zoom-in subindo
])
TRH = "Las muy ricas horas · c. 1416"
TAC = "Tacuinum Sanitatis · s. XIV"
LUT = "Salterio de Luttrell · c. 1330"

# páginas verticais das Très Riches Heures: desce (tilt) até a cena dos camponeses na base
TRH_POS = {"febrero": [80, 88], "marzo": [80, 94], "junio": [78, 92], "julio": [74, 90], "septiembre": [84, 97],
           "octubre": [80, 94], "noviembre": [72, 88], "diciembre": [72, 88]}
import os
CAND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cand")
SUB = {"excavacion": "cabanas", "trigo": "centeno", "panadero": "panoscuro", "ale": "sirvientes", "olla": "febrero", "cocina": "sirvientes",
       "vaca": "marzo", "matanza": "noviembre", "jamon": "diciembre", "mantequilla": "ovejas", "huevos": "febrero", "legumbres": "junio",
       "puerros": "octubre", "manzanas": "septiembre", "iglesia": "castillo", "pesca": "junio", "mercado": "aldea", "granero": "julio",
       "lluvia": "octubre", "hambruna": "febrero", "festin": "banquete", "especias": "banquete"}
TRH_TAG = {"febrero": "febrero", "marzo": "marzo", "junio": "junio", "julio": "julio", "septiembre": "septiembre", "octubre": "octubre", "noviembre": "noviembre", "diciembre": "diciembre"}
def I(start, src, tag=None, kb=None):
    if src in SUB and not os.path.exists(f"{CAND}/{src}_1.jpg"):     # imagem ainda não baixada → substituta real
        src = SUB[src]
        tag = f"{TRH} · {TRH_TAG[src]}" if src in TRH_TAG else None
    kb = dict(kb or next(KB))
    if src in TRH_POS and "pos" not in kb:
        kb["pos"] = TRH_POS[src]
        if src == "febrero": kb.update({"from": [1.3, 10, 0], "to": [1.3, 7, 0]})   # foco na cabana à esquerda
    s = {"start": start, "type": "image", "src": f"img/{src}.jpg", "kb": kb}
    if tag: s["tag"] = tag
    return s
def T(start, title, kicker=None, sub=None, **kw):
    s = {"start": start, "type": "title", "title": title}
    if kicker: s["kicker"] = kicker
    if sub: s["sub"] = sub
    s.update(kw); return s
def L(start, kicker, items):
    return {"start": start, "type": "list", "kicker": kicker, "items": [{"text": t, "at": a} for t, a in items]}
def FIRE(start, pot=False, tag=None):
    s = {"start": start, "type": "image", "effect": "fire", "fire": {"x": 50, "y": 96 if pot else 92, "w": 380 if pot else 520, "pot": pot}}
    if tag: s["tag"] = tag
    return s
def SPLIT(start, l, ll, r, rl, tag=None):
    s = {"start": start, "type": "split", "left": {"src": f"img/{l}.jpg", "label": ll, "kb": {"from": [1.1, 0, 4], "to": [1.18, 0, 4]}},
         "right": {"src": f"img/{r}.jpg", "label": rl, "kb": {"from": [1.4, 0, -8], "to": [1.5, 0, -8]}}}
    if tag: s["tag"] = tag
    return s
def MAP(start, m, cam, pins=(), labels=(), tag=None, route=None):
    s = {"start": start, "type": "map", "map": m, "cam": cam, "pins": list(pins), "labels": list(labels)}
    if tag: s["tag"] = tag
    if route: s["route"] = route
    return s

EU, ING = "mapa_europa.json", "mapa_ing.json"
WC = [1127, 665]; CAM_WC = {"from": [1.0, 1000, 620], "to": [3.0, 1127, 665], "at": 0, "dur": 2.2}

S = [
  # ── B. Não existia uma única dieta ─────────────────────────────
  T("pero hay algo", "Una aclaración", "Antes de seguir"),
  T("no existía", "No existía una\núnica dieta", "En la Edad Media"),
  MAP("un campesino de", EU, {"from": [1.0, 960, 600], "to": [1.25, 960, 620], "at": 0, "dur": 5},
      pins=[{"id": "inglaterra", "label": "Inglaterra", "at": 0.3}, {"id": "francia", "label": "Francia", "at": "francia"},
            {"id": "italia", "label": "Italia", "at": "italia"}, {"id": "alemania", "label": "Alemania", "at": "alemania"}], tag="Europa medieval"),
  L("incluso dentro", "Dependía de", [("La estación", "estación"), ("La riqueza", "riqueza"), ("Mercados · ríos · pesca", "mercados")]),
  MAP("por eso para", ING, {"from": [1.0, 960, 560], "to": [1.4, 1040, 600], "at": 0, "dur": 6},
      pins=[{"id": "inglaterra", "label": "Inglaterra rural", "sub": "siglos XIII y XIV", "at": "inglaterra"}], tag="Nuestro escenario"),
  I("utilizando evidencias", "excavacion", "Arqueología"),
  # ── C. Cereais, pão e ale ──────────────────────────────────────
  I("y para empezar", "junio", TRH),
  T("todas las mesas", "Los cereales", "El alimento que dominaba"),
  L("el trigo la", "Los cuatro granos", [("Trigo", "trigo"), ("Cebada", "cebada"), ("Centeno", "centeno"), ("Avena", "avena")]),
  I("se utilizaban", "trigo"),
  I("su importancia", "julio", TRH),
  T("de hecho algunas", "80%", "De las calorías de un campesino", "a comienzos del siglo XIV", count={"from": 0, "to": 80, "suffix": "%", "at": 0.3, "dur": 1.8}),
  T("y aquí viene", "Incluso\nla nobleza", "Un dato sorprendente"),
  T("podían representar entre", "65–70%", "De la energía de los nobles", "también venía de los cereales"),
  I("es decir los", "banquete", "Banquete", kb={"from": [1.35, -5, -12], "to": [1.35, 5, -12]}),
  I("la diferencia era que", "festin"),
  T("uno de los productos", "El pan", "El producto más importante"),
  I("sin embargo no", "panadero", "Panadero medieval"),
  L("la calidad dependía", "La calidad dependía de", [("El cereal", "cereal"), ("La molienda", "molienda"), ("El dinero", "capacidad")]),
  I("los hogares más humildes", "panoscuro", "Pan de centeno"),
  SPLIT("eran panes generalmente", "panoscuro", "Pan oscuro", "trigo", "Pan blanco"),
  I("para una familia campesina el", "febrero", TRH + " · febrero"),
  T("pero el grano", "No solo pan", "El grano también era"),
  I("también se utilizaba", "ale", TAC),
  T("el ale era", "Ale", "Bebida fermentada de cereales", "parecida a una cerveza"),
  I("formaba parte", "aldea"),
  I("por eso cuando", "trilla", LUT),
  L("pan ale y", "Tres formas de aprovechar el grano", [("Pan", "pan"), ("Ale", "ale"), ("Potaje", "potaje")]),
  # ── D. Potaje ─────────────────────────────────────────────────
  T("y aquí aparece", "El potaje", "El plato más representativo"),
  FIRE("imagina una gran", pot=True, tag="La olla"),
  L("puede haber avena", "En la olla", [("Avena", "avena"), ("Guisantes · habas", "guisantes"), ("Cebollas · puerros", "cebollas"), ("Coles", "coles")]),
  I("el resultado es", "olla"),
  T("este plato se", "Potage", "Así se llamaba", "o potaje"),
  I("su composición", "cocina"),
  L("mientras que otras", "Algunas familias añadían", [("Grasa animal", "grasa"), ("Queso", "queso"), ("Algo de carne", "carne")]),
  T("lo interesante es", "No es una receta\nde película"),
  I("existen pruebas", "excavacion", "Pruebas arqueológicas"),
  MAP("en el asentamiento", ING, CAM_WC, pins=[{"id": "westcotton", "label": "West Cotton", "sub": "Northamptonshire", "at": "west"}], tag="Inglaterra"),
  L("encontraron evidencias", "Restos en las ollas", [("Carne de vacuno", "vacuno"), ("Carne de ovino", "ovino"), ("Repollo · puerro", "repollo")]),
  I("también identificaron", "ovejas", "Productos lácteos", kb={"from": [1.5, -14, 2], "to": [1.6, -17, 2]}),
  I("esto demuestra", "marzo", TRH + " · marzo"),
  T("no todos vivían", "No solo pan\nduro y agua"),
  I("pero tampoco", "trilla"),
  # ── E. A carne ────────────────────────────────────────────────
  T("y aquí llegamos", "La carne", "Una cuestión fundamental"),
  I("para un campesino medieval los", "vaca"),
  L("una vaca podía", "Una vaca daba", [("Leche", "leche"), ("Trabajo", "tareas"), ("Un ternero", "ternero")]),
  I("una oveja ofrecía", "ovejas", LUT),
  I("los cerdos también", "noviembre", TRH + " · noviembre"),
  T("por eso sacrificar", "¿Comer o\nconservar?", "Una decisión difícil"),
  I("en algunas casas", "matanza"),
  T("para muchos hogares", "Más cereal\nque carne", "Fuente de calorías"),
  I("cuando una familia conseguía", "diciembre", TRH + " · diciembre"),
  L("algunas se consumían", "Para conservar la carne", [("Salazón", "salas"), ("Ahumado", "ahumado"), ("Secado", "secado")]),
  I("el objetivo era", "jamon"),
  # ── F. Leite, ovos, legumes, frutas ───────────────────────────
  T("pero la carne no", "Leche, queso\ny huevos", "Otros productos animales"),
  I("la leche podía", "mantequilla"),
  I("estos productos eran", "ovejas", "Ordeño · " + LUT, kb={"from": [1.2, -8, 0], "to": [1.3, -12, 0]}),
  T("en algunas fuentes", "Quesos verdes", "En las fuentes medievales", "quesos frescos o jóvenes"),
  MAP("las investigaciones arqueológicas de", ING, {"from": [3.0, 1127, 665], "to": [3.3, 1127, 665], "at": 0, "dur": 8},
      pins=[{"id": "westcotton", "label": "West Cotton", "sub": "productos lácteos", "at": 0.3}], tag="De nuevo, West Cotton"),
  I("los huevos eran", "huevos", TAC),
  I("aunque su disponibilidad", "cabanas"),
  I("además los campesinos", "legumbres", TAC),
  T("los guisantes y", "Guisantes\ny habas", "Especialmente importantes"),
  I("también podían consumir", "puerros", TAC),
  I("en determinadas épocas", "septiembre", TRH + " · septiembre"),
  I("pero no debemos", "octubre", TRH + " · octubre"),
  L("la disponibilidad dependía", "Todo dependía de lo que podía", [("Crecer", "crecer"), ("Cosecharse", "cosechar"), ("Conservarse", "conservar"), ("Comprarse", "conseguirse")]),
  # ── G. Religião e peixe ───────────────────────────────────────
  I("y había otro", "iglesia"),
  T("la religión", "La religión", "Lo que podía cambiarlo todo"),
  I("y esa influencia", "sirvientes", LUT, kb={"from": [1.55, 3, -12], "to": [1.55, -3, -12]}),
  L("en determinados días", "Días de abstinencia", [("Ciertos días de la semana", "semana"), ("Periodos religiosos", "periodos"), ("Sin carne de cuatro patas", "cuatro")]),
  T("la cuaresma era", "Cuaresma", "El periodo más conocido", "y otros días de abstinencia"),
  T("en esas ocasiones", "El pescado", "En esos días"),
  I("en inglaterra se", "pesca"),
  L("el arenque fue", "Los más consumidos", [("Arenque", "arenque"), ("Anguila", "anguila")]),
  L("algunos se comían", "El pescado se comía", [("Fresco", "frescos"), ("Salado · ahumado · secado", "salas")]),
  T("pero había una diferencia", "No todos\ntenían acceso", "Una diferencia importante"),
  MAP("una familia que vivía", ING, {"from": [1.0, 960, 540], "to": [1.15, 1000, 560], "at": 0, "dur": 7},
      labels=[{"text": "Mar del Norte", "xy": [1560, 420]}, {"text": "Interior", "xy": [1010, 640]}], tag="Costa e interior"),
  I("además los precios", "mercado"),
  MAP("los estudios arqueológicos realizados", ING, {"from": [1.0, 1000, 620], "to": [3.0, 1204, 693], "at": 0, "dur": 2.2},
      pins=[{"id": "cambridge", "label": "Cambridge", "sub": "estudios arqueológicos", "at": "cambridge"}], tag="Inglaterra"),
  L("variaba de acuerdo", "Dependía de", [("La posición social", "posición"), ("La riqueza", "riqueza"), ("El lugar", "lugar")]),
  I("por eso las reglas", "iglesia"),
  I("pero no significaban", "aldea"),
  # ── H. Refeições e significado social ─────────────────────────
  T("y tampoco existía", "Sin horario fijo", "Las comidas"),
  I("el trabajo agrícola", "julio", TRH),
  I("en los documentos", "cosecha", TAC),
  T("la comida también", "Un significado\nsocial"),
  I("los campesinos podían", "trilla", LUT),
  # ── I. Conservação ────────────────────────────────────────────
  T("pero había un problema", "Conservarlos", "Un problema todavía mayor"),
  T("hoy podemos guardar", "Sin\nrefrigerador", "Hoy es fácil"),
  I("un campesino medieval no", "febrero", TRH),
  L("la carne podía", "Las técnicas", [("Salar", "salarse"), ("Ahumar", "ahumarse"), ("Secar", "secarse"), ("Salazón del pescado", "pescado")]),
  I("algunos productos se", "jamon"),
  I("los cereales eran especialmente", "granero", "Granero medieval"),
  T("sin embargo incluso", "Ninguna reserva\nera segura"),
  # ── J. Clima ──────────────────────────────────────────────────
  T("todo dependía de las", "Las cosechas", "Todo dependía de"),
  I("la agricultura dependía", "lluvia"),
  I("las temperaturas", "cabanas"),
  T("y cuando una cosecha", "Devastador", "Cuando una cosecha fallaba"),
  # ── K. A grande fome ──────────────────────────────────────────
  I("para comprender la", "hambruna"),
  T("la gran hambruna", "1315–1322", "La gran hambruna"),
  MAP("durante aquellos años", EU, {"from": [1.0, 960, 560], "to": [1.15, 960, 560], "at": 0, "dur": 12},
      pins=[{"id": "inglaterra", "label": "Lluvias", "at": "lluvias"}, {"id": "francia", "label": "Inundaciones", "at": "inundaciones"},
            {"id": "alemania", "label": "Frío", "at": "frías"}], tag="Europa · 1315"),
  {"start": "en inglaterra algunas", "type": "bars", "rows": [
      {"label": "1315", "a": 25, "value": "−25%", "at": "25", "color": "#c8452f"},
      {"label": "1316", "a": 47, "value": "−47%", "at": "47", "color": "#c8452f"}],
   "legend": None, "tag": "Producción de cereales · Inglaterra"},
  T("en comparación", "Casi la mitad", "En 1316 se perdió"),
  T("pero el problema no", "No terminó ahí"),
  MAP("a partir de", ING, {"from": [1.0, 960, 600], "to": [1.3, 940, 640], "at": 0, "dur": 6},
      pins=[{"id": "inglaterra", "label": "Inglaterra", "at": "inglaterra"}, {"id": "gales", "label": "Gales", "at": "gales", "side": "left"}], tag="Peste bovina · 1319"),
  I("la pérdida de", "vaca"),
  T("los estudios históricos", "Mortalidad\nextrema", "En los rebaños señoriales"),
  I("para una familia campesina la", "febrero"),
  L("primero faltaban", "La espiral", [("Faltan cereales", "cereales"), ("Faltan animales", "animales"), ("Suben los precios", "precios"), ("Se agotan las reservas", "reservas")]),
  I("una familia que había", "cabanas"),
  I("algunas personas tenían", "hambruna"),
  I("otras dependían", "iglesia"),
  T("los más vulnerables", "Hambre", "Los más vulnerables"),
  T("la crisis demuestra", "Variedad no era\nseguridad", "La crisis demuestra"),
  I("todo podía cambiar", "lluvia"),
  # ── L. De volta ao castelo ────────────────────────────────────
  I("pero ahora debemos", "castillo", "De vuelta al castillo"),
  I("la nobleza también", "festin"),
  T("como hemos visto", "También\ncereales", "En la mesa noble"),
  T("sin embargo los hogares", "Mucha más\nvariedad", "Los hogares privilegiados"),
  L("sus cocinas podían", "En sus cocinas", [("Carnes", "carne"), ("Pescados", "pescados"), ("Aves", "aves"), ("Quesos · frutas", "quesos")]),
  I("los hogares más ricos", "cocina"),
  I("también podían adquirir", "especias", "Comercio de especias"),
  L("especias como la", "Especias", [("Pimienta", "pimienta"), ("Canela", "canela"), ("Jengibre", "jengibre")]),
  I("la carne y el", "banquete", kb={"from": [1.3, 6, -10], "to": [1.3, -6, -10]}),
  I("algunas familias aristocráticas", "diciembre", TRH),
  T("y aquí está", "La verdadera\ndiferencia"),
  SPLIT("mientras un campesino", "cosecha", "Campesino", "banquete", "Noble"),
  I("un noble tenía", "festin"),
  T("la riqueza no", "Protección", "La riqueza daba", "frente a la naturaleza"),
  I("un señor poderoso", "granero"),
  I("una familia campesina pobre", "cabanas"),
  I("la diferencia también", "sirvientes", LUT, kb={"from": [1.55, -3, -12], "to": [1.55, 3, -12]}),
  I("en los hogares humildes", "febrero"),
  # ── M. Sociedade complexa ─────────────────────────────────────
  T("pero debemos recordar", "Una sociedad\ncompleja", "Algo importante"),
  L("existían familias rurales", "Había de todo", [("Campesinos prósperos", "prósperas"), ("Pequeños propietarios", "pequeños"), ("Trabajadores sin tierra", "trabajadores"), ("Nobles ricos y modestos", "nobleza")]),
  I("la sociedad medieval", "marzo"),
  L("aun así la", "La desigualdad se veía en", [("Los alimentos", "alimentos"), ("Las cantidades", "cantidades"), ("Los años difíciles", "años")]),
  # ── N. Fechamento ─────────────────────────────────────────────
  FIRE("al final cuando", pot=True),
  T("debemos imaginar", "Una economía\nentera"),
  I("los campos los", "marzo"),
  I("las cosechas las", "septiembre"),
  I("la religión y", "iglesia"),
  L("el pan proporcionaba", "En resumen", [("Pan · energía", "pan"), ("Ale · cereal bebido", "ale"), ("Potaje · todo junto", "potaje")]),
  I("las legumbres las", "legumbres"),
  I("y la carne o", "noviembre"),
  I("pero cuando llegaban", "lluvia"),
  I("quizá lo más", "aldea"),
  SPLIT("pero tener posibilidades", "cosecha", "Campesino", "banquete", "Noble"),
  I("para un noble", "banquete", kb={"from": [1.25, 4, -8], "to": [1.35, 4, -8]}),
  I("para un campesino era", "trilla"),
  # ── O. Pergunta final e encerramento ──────────────────────────
  T("y ahora quiero", "Un mes en la\nInglaterra medieval", "Ahora quiero preguntarte"),
  SPLIT("elegirías la", "cosecha", "Campesino", "banquete", "Noble", tag="¿Qué elegirías?"),
  T("cuéntamelo en", "¿Campesino\no noble?", "Tu elección", "cuéntamelo en los comentarios"),
  I("porque detrás de", "castillo"),
  T("la de millones", "Sobrevivir\nun día más"),
]
for s in S:
    if s.get("type") == "bars" and s.get("legend") is None: s.pop("legend")
cfg = dict(base)
cfg["audio"] = "narracion.mp3"
cfg["overlays"] = [
    {"type": "subscribe", "start": "cereales", "dur": 5.4, "name": "El Mapa de los Reinos", "logo": "img/logo.png"},
    {"type": "subscribe", "start": "acompáñanos", "dur": 6.0, "name": "El Mapa de los Reinos", "logo": "img/logo.png"},
]
cfg["scenes"] = base["scenes"] + S
json.dump(cfg, open(out, "w"), ensure_ascii=False, indent=1)
print(len(cfg["scenes"]), "cenas")
