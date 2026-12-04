"""Monta uma pasta portátil do Tesseract para Windows a partir do conda-forge.

Baixa os pacotes listados em tesseract-packages.txt, extrai tesseract.exe e só as
DLLs de que ele realmente depende (seguindo a tabela de importações), mais os
modelos de idioma. Uso: python fetch_tesseract.py <pasta-de-saída>
Requer: pip install zstandard pefile
"""
import io, os, sys, shutil, tarfile, zipfile, urllib.request
import zstandard, pefile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'tessbin')
LANGS = 'por eng spa fra deu ita lat'.split()
BASE = 'https://conda.anaconda.org/conda-forge/win-64/'
SYSTEM = set('advapi32 bcrypt crypt32 gdi32 iphlpapi kernel32 secur32 user32 wldap32 ws2_32 ole32 shell32 shlwapi rpcrt4 ntdll'.split())

pkgs = [l.strip() for l in open(os.path.join(HERE, 'tesseract-packages.txt')) if l.strip() and not l.startswith('#')]
stage = OUT + '.stage'
shutil.rmtree(stage, ignore_errors=True); os.makedirs(stage)
for fn in pkgs:
    print('baixando', fn, flush=True)
    data = urllib.request.urlopen(BASE + fn, timeout=600).read()
    z = zipfile.ZipFile(io.BytesIO(data))
    for n in z.namelist():
        if not (n.startswith('pkg-') and n.endswith('.tar.zst')):
            continue
        rd = zstandard.ZstdDecompressor().stream_reader(io.BytesIO(z.read(n)))
        with tarfile.open(fileobj=rd, mode='r|') as t:
            for m in t:
                if not m.isfile():
                    continue
                low = m.name.lower()
                keep = (low.endswith(('.dll', '.exe')) and (low.startswith('library/bin/') or '/' not in low)) \
                    or m.name in [f'share/tessdata/{l}.traineddata' for l in LANGS]
                if keep:
                    t.extract(m, stage, filter='data')

avail = {}
for root, _, files in os.walk(stage):
    for f in files:
        if f.lower().endswith(('.dll', '.exe')):
            avail.setdefault(f.lower(), os.path.join(root, f))
need, todo, missing = set(), ['tesseract.exe'], set()
while todo:
    n = todo.pop()
    if n in need:
        continue
    need.add(n)
    pe = pefile.PE(avail[n], fast_load=True)
    pe.parse_data_directories(directories=[pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_IMPORT']])
    for e in getattr(pe, 'DIRECTORY_ENTRY_IMPORT', []):
        d = e.dll.decode().lower()
        if d in avail:
            todo.append(d)
        elif not d.startswith('api-ms-win') and d[:-4] not in SYSTEM:
            missing.add(d)
if missing:
    sys.exit('DLLs ausentes: ' + ', '.join(sorted(missing)))
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(os.path.join(OUT, 'tessdata'))
for n in need:
    shutil.copy(avail[n], OUT)
for l in LANGS:
    shutil.copy(os.path.join(stage, 'share', 'tessdata', l + '.traineddata'), os.path.join(OUT, 'tessdata'))
shutil.rmtree(stage)
print('Tesseract pronto em', OUT, '-', len(need), 'arquivos')
