#!/bin/sh
# Marca un parche nuevo de Hostile Zone ANTES de publicar (git push). Igual que en NOX.
# Uso:  sh hz-servidor/parche.sh "Título" "novedad 1" "novedad 2" ...
#       OPCIONAL=1 sh hz-servidor/parche.sh "Título" "novedad"     (no obliga a actualizar: sirve para arreglos chicos)
# Qué hace:
#  - pone la versión (AAAAMMDDHHMM, hora de Paraguay) en fps/index.html (HZ_BUILD)
#  - escribe fps/parche.json: build, min (igual a build: obligatorio), título y novedades
#  - suma el parche a fps/parches.json (historial, el más nuevo primero, hasta 80)
# El juego compara su HZ_BUILD con "min" y muestra "Parche obligatorio" en el menú, al terminar una partida
# y antes de entrar a una sala. Nunca en medio de una partida.
set -e
cd "$(dirname "$0")/.."
B=$(TZ=America/Asuncion date +%Y%m%d%H%M)
T="$1"; shift || true
# cada skin de personaje necesita su tarjeta de invitación (hz-servidor/inv, una por equipo). Sin eso el parche no se marca
python3 hz-servidor/herramientas/faltan.py
python3 - "$B" "$T" "$@" <<'PY'
import json,re,sys,os
b,t,notas=sys.argv[1],sys.argv[2],sys.argv[3:]
assert t and notas,'falta el título o al menos una novedad (se muestran en el aviso de actualización)'
p='fps/index.html';s=open(p,encoding='utf-8').read()
s2,n=re.subn(r"const HZ_BUILD='[^']*';",f"const HZ_BUILD='{b}';",s,count=1)
assert n==1,'no encontré HZ_BUILD en fps/index.html'
open(p,'w',encoding='utf-8').write(s2)
viejo={}
try:viejo=json.load(open('fps/parche.json',encoding='utf-8'))
except Exception:pass
mn=viejo.get('min',b) if os.environ.get('OPCIONAL')=='1' else b
json.dump({'build':b,'min':mn,'titulo':t,'notas':notas},open('fps/parche.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
try:hist=json.load(open('fps/parches.json',encoding='utf-8'))
except Exception:hist=[]
hist=[h for h in hist if h.get('build')!=b];hist.insert(0,{'build':b,'titulo':t,'notas':notas})
json.dump(hist[:80],open('fps/parches.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('parche',b,'| mínimo para jugar',mn,'(obligatorio)' if mn==b else '(opcional)')
PY
