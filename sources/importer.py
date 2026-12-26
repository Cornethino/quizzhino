"""Extrait les questions françaises des quiz OpenQuizzDB (CC BY-SA 4.0) listés dans categories.txt vers openquizzdb.tsv.
Usage : python3 -I importer.py <dossier data du dépôt Zeuh/OpenQuizzDB>"""
import csv,re,sys,pathlib,collections
D=pathlib.Path(__file__).parent;S=pathlib.Path(sys.argv[1]);N={'Débutant':1,'Confirmé':2,'Expert':3}
def txt(b):
    try:s=b.decode('utf-8-sig')
    except UnicodeDecodeError:s=b.decode('cp1252','replace')
    return re.sub('[\x80-\x9f]',lambda m:m[0].encode('latin1').decode('cp1252','replace'),s)
# Formulations qui vieillissent mal (la copie date de 2022)
PERIME=re.compile(r"actuel|à ce jour|aujourd'hui|de nos jours|toujours en|dernièrement|récemment|record|le plus titré|la plus titrée|en 20(1[4-9]|2\d)|prochain|est l'âge|combien.*(remport|gagn|abonné|utilisateur|habitants)|qui (est|dirige) (le|la) (président|premier ministre|ministre|maire|entraîneur|PDG)|ces dernières années|l'an dernier|cette année",re.I)
CRU=re.compile(r"\bsex|porno|érotiqu|prostitu|orgasm|pénis|vagin|fellation|\bnue?s?\b.*(pos|photo)|godemich|coït|masturb",re.I)
# Questions fausses ou maladroites repérées à la relecture
EXCLUES=set((D/'exclues.txt').read_text().split())
out=[];rej=collections.Counter();vus=set()
for l in (D/'categories.txt').read_text().splitlines():
    if l[0]=='#':continue
    k,_,ids=l.split('|')
    for i in ids.split():
        t=re.search(r'TITRE\s*: (.*)',(S/f'openquizzdb_{i}.desc').read_text('utf-8','replace'))[1].strip();n=0
        for r in csv.reader(txt((S/f'openquizzdb_{i}.csv').read_bytes()).splitlines(),delimiter=';'):
            p=[j for j,x in enumerate(r) if x in N]
            if not p or p[0]<6:rej['ligne']+=len(r)>0 and bool(p);continue
            p=p[0]
            if len(r[1])==2 and r[1]!='fr':continue
            n+=1;q,*o=[re.sub(r'\s+',' ',x).strip() for x in r[p-5:p]];x=re.sub(r'\s+',' ',r[p+1] if len(r)>p+1 else '').strip()
            if '�' in q+''.join(o)+x or not all([q,*o]) or len({a.lower() for a in o})<4:rej['invalide']+=1;continue
            if f'q{i}_{n}' in EXCLUES:rej['exclue']+=1;continue
            if PERIME.search(q):rej['périmée']+=1;continue
            if CRU.search(' '.join([q,*o,x])):rej['crue']+=1;continue
            if q.lower() in vus:rej['doublon']+=1;continue
            if re.search(r'http|www\.',x) or PERIME.search(x):x=''
            vus.add(q.lower());out.append([f'q{i}_{n}',k,str(N[r[p]]),t,q,*o,x])
(D/'openquizzdb.tsv').write_text('\n'.join('\t'.join(r) for r in out)+'\n')
c=collections.defaultdict(lambda:[0]*4)
for r in out:c[r[1]][int(r[2])]+=1
print(len(out),dict(rej));print({k:v[1:] for k,v in c.items()})
