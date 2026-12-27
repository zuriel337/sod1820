#!/bin/sh
# Build and add the few files the page loads by address. Usage: sh pack.sh <outDir>
cd "$(dirname "$0")" && LAB_OUT="$1" timeout 250 npx vite build --config vite.config.mjs --logLevel error || exit 1
python3 - "$1" <<'P'
import base64,glob,sys,pathlib
out=pathlib.Path(sys.argv[1]); repo=pathlib.Path('../../../..')
js=glob.glob(str(out/'assets/*.js'))+[str(out/'index.html')]
for name in ('canonical-lockup-128.webp','canonical-lockup-384.webp'):
    uri='data:image/webp;base64,'+base64.b64encode((repo/'public/brand/2029'/name).read_bytes()).decode()
    for f in js:
        p=pathlib.Path(f); t=p.read_text(); n=t.replace('./brand/2029/'+name,uri).replace('/brand/2029/'+name,uri)
        if n!=t: p.write_text(n)
P
mkdir -p "$1/fonts" && cp ../../../../public/fonts/*.woff2 "$1/fonts/"
