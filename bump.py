#!/usr/bin/env python3
"""Noi Due — cambia il numero di versione in tutti i punti in un colpo solo (T7, v1.50.0).

Uso (dalla cartella noi_due):   python3 bump.py 1.51.0
Cambia: index.html (meta app-version e tutti i ?v=), sw.js (VERSION e tutti i ?v= dell'elenco SHELL),
manifest.json (?v= delle icone). Crea note_noidue/NOTE_<versione>.txt se non c'è, con la riga finale di rito.
Alla fine controlla che in tutti i file ci sia solo il numero nuovo; se no, si ferma e dice dove.
"""
import re, sys, os, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
def main():
    if len(sys.argv) != 2 or not re.fullmatch(r'\d+\.\d+\.\d+', sys.argv[1]):
        print('Uso: python3 bump.py 1.51.0'); sys.exit(2)
    v = sys.argv[1]
    files = {'index.html': None, 'sw.js': None, 'manifest.json': None}
    for f in files:
        p = os.path.join(HERE, f); s = open(p, encoding='utf-8').read()
        s = re.sub(r'\?v=\d+\.\d+\.\d+', '?v=' + v, s)
        if f == 'index.html': s = re.sub(r'(<meta name="app-version" content=")[^"]*(")', r'\g<1>' + v + r'\g<2>', s)
        if f == 'sw.js': s = re.sub(r"(const VERSION = ')[^']*(';)", r'\g<1>' + v + r'\g<2>', s)
        open(p, 'w', encoding='utf-8').write(s); files[f] = s
    # controllo: nessun altro numero di versione
    bad = []
    for f, s in files.items():
        for m in re.finditer(r'\?v=(\d+\.\d+\.\d+)', s):
            if m.group(1) != v: bad.append(f'{f}: ?v={m.group(1)}')
    if f'content="{v}"' not in files['index.html']: bad.append('index.html: meta app-version')
    if f"const VERSION = '{v}';" not in files['sw.js']: bad.append('sw.js: VERSION')
    shell = re.search(r'const SHELL = \[(.*?)\];', files['sw.js'], re.S).group(1)
    for need in ['suite.js', 'style.css', 'suite-ui.css', 'suite-tokens.css', 'app.js', 'manifest.json']:
        if f'./{need}?v={v}' not in shell: bad.append(f'sw.js SHELL: manca ./{need}?v={v}')
    for need in ['suite.js', 'style.css', 'suite-ui.css', 'suite-tokens.css', 'app.js', 'manifest.json']:
        if f'{need}?v={v}' not in files['index.html']: bad.append(f'index.html: manca {need}?v={v}')
    if bad:
        print('ATTENZIONE, da sistemare a mano:'); [print('  -', b) for b in bad]; sys.exit(1)
    note = os.path.join(HERE, 'note_noidue', f'NOTE_{v}.txt')
    if not os.path.exists(note):
        d = datetime.date.today().strftime('%d/%m/%Y')
        open(note, 'w', encoding='utf-8').write(f'NOI DUE {v} — {d}\n\n- \n\nPer aggiornare: pubblica su GitHub i file della cartella principale, poi chiudi e riapri l\'app. In fondo alla Home deve comparire "Versione {v}".\n')
        print('Creato', os.path.relpath(note, HERE))
    print(f'Versione {v} in index.html, sw.js e manifest.json: tutto coerente.')
main()
