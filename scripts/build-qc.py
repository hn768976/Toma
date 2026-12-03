#!/usr/bin/env python3
"""Assemble QC-report.md from QC-report.template.md, the metric JSONs and qc/notes/*.md."""
import os, re, subprocess, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tpl = open(os.path.join(root, 'QC-report.template.md')).read()
tables = os.path.join(root, 'scripts', 'qc-tables.py')

def run(*args):
    return subprocess.run([sys.executable, tables, *args], capture_output=True, text=True, cwd=root).stdout.strip()

def sub(m):
    key = m.group(1)
    if key == 'LOOKDEV_A': return run('lookdev', 'plexus-wave')
    if key == 'LOOKDEV_B': return run('lookdev', 'graph-paper')
    if key.startswith('CHECKS_'): return run('checks', 'qc', key[7:])
    if key.startswith('OVERTIME_'):
        name = key[9:]
        return run('overtime', 'qc', name, *(['--v2'] if 'V2-graph' in name else []))
    note = os.path.join(root, 'qc', 'notes', key.lower() + '.md')
    return open(note).read().strip() if os.path.exists(note) else f'_(pending: {key})_'

out = re.sub(r'\{\{([A-Za-z0-9_\-]+)\}\}', sub, tpl)
open(os.path.join(root, 'QC-report.md'), 'w').write(out)
print('written', len(out), 'chars; pending:', out.count('_(pending'))
