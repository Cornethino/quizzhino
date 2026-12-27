"""Construit public/*.json à partir des fichiers texte. Usage : python3 build.py countries.json
Ajouter des questions : toujours à la fin des fichiers (l'ordre donne l'identifiant de chaque question)."""
import json,re,sys,unicodedata,pathlib,collections
D=pathlib.Path(__file__).parent
NAMES={'CD':'République démocratique du Congo','CG':'République du Congo','CV':'Cap-Vert','SZ':'Eswatini','PW':'Palaos','SR':'Suriname','MU':'Maurice','NG':'Nigeria','ST':'Sao Tomé-et-Principe','SA':'Arabie saoudite','VA':'Vatican','VN':'Vietnam','MM':'Birmanie','IL':'Israël','PS':'Palestine'}
CAP=dict(l.split('=') for l in """AE=Abou Dabi
AM=Erevan
AD=Andorre-la-Vieille
AF=Kaboul
AT=Vienne
AZ=Bakou
BE=Bruxelles
BD=Dacca
BR=Brasilia
BT=Thimphou
CH=Berne
CN=Pékin
CO=Bogota
CU=La Havane
CY=Nicosie
DK=Copenhague
DO=Saint-Domingue
DZ=Alger
EG=Le Caire
ET=Addis-Abeba
GB=Londres
GE=Tbilissi
GQ=Ciudad de la Paz
GR=Athènes
GD=Saint-Georges
GT=Guatemala
AG=Saint John's
IN=New Delhi
IR=Téhéran
IQ=Bagdad
KG=Bichkek
KI=Tarawa-Sud
KR=Séoul
KW=Koweït
LB=Beyrouth
LK=Sri Jayawardenapura
LU=Luxembourg
MD=Chisinau
MV=Malé
MX=Mexico
MT=La Valette
MN=Oulan-Bator
NP=Katmandou
OM=Mascate
PA=Panama
PH=Manille
PL=Varsovie
PT=Lisbonne
RO=Bucarest
RU=Moscou
SA=Riyad
SD=Khartoum
SG=Singapour
SM=Saint-Marin
SO=Mogadiscio
SS=Djouba
ST=Sao Tomé
SY=Damas
SZ=Mbabane
TJ=Douchanbé
TM=Achgabat
UA=Kiev
US=Washington
UZ=Tachkent
VA=Cité du Vatican
VN=Hanoï
YE=Sanaa
ZA=Pretoria
PY=Asuncion
TO=Nuku'alofa
MM=Naypyidaw""".splitlines())
NOTE={'BO':"Sucre est la capitale constitutionnelle, mais le gouvernement siège à La Paz.",'ZA':"Pretoria abrite le gouvernement, Le Cap le Parlement et Bloemfontein la Cour suprême d'appel.",
'LK':"Colombo, toute proche, reste la capitale économique.",'GQ':"Elle a remplacé Malabo en janvier 2026.",'SZ':"Mbabane est la capitale administrative, Lobamba la capitale royale.",'NL':"Le gouvernement siège pourtant à La Haye.",
'CI':"Abidjan est la plus grande ville du pays.",'AU':"Elle a été créée pour départager Sydney et Melbourne.",'TR':"Istanbul est plus peuplée, mais n'est plus capitale depuis 1923.",'BR':"Elle a remplacé Rio de Janeiro en 1960.",
'MM':"Elle a remplacé Rangoun en 2005.",'KZ':"Elle s'est appelée Noursoultan de 2019 à 2022.",'NG':"Elle a remplacé Lagos en 1991.",'TZ':"Dar es Salam reste la plus grande ville.",'BI':"Elle a remplacé Bujumbura en 2019.",
'MA':"Casablanca est la plus grande ville du pays.",'CH':"Zurich est la plus grande ville. Berne est officiellement la « ville fédérale ».",'US':"La ville forme le district de Columbia, hors de tout État.",'CA':"Elle se trouve en Ontario, à la limite du Québec.",
'NZ':"Auckland est la plus grande ville du pays.",'VN':"Hô Chi Minh-Ville, l'ancienne Saïgon, est plus peuplée.",'IN':"Mumbai est la capitale économique.",'PK':"Elle a remplacé Karachi dans les années 1960.",'NR':"Nauru n'a pas de capitale officielle : Yaren abrite le gouvernement.",
'ID':"Une nouvelle capitale, Nusantara, est en construction à Bornéo.",'BJ':"Cotonou est la plus grande ville et le siège du gouvernement.",'EC':"Guayaquil et Quito sont les deux plus grandes villes.",'MN':"Son nom signifie « héros rouge »."}
FN={'AF':"C'est le drapeau de la République, encore utilisé à l'ONU. Les talibans en utilisent un autre.",'SY':"Ce drapeau vert, blanc et noir a remplacé l'ancien après la chute de Bachar el-Assad, fin 2024.",'NP':"C'est le seul drapeau national qui n'est pas un rectangle ou un carré.",
'TD':"Il est presque identique à celui de la Roumanie.",'RO':"Il est presque identique à celui du Tchad.",'ID':"Il ressemble beaucoup à celui de Monaco.",'MC':"Il ressemble beaucoup à celui de l'Indonésie.",'PL':"Blanc en haut, rouge en bas : l'inverse de l'Indonésie.",
'IE':"Même trio que la Côte d'Ivoire, dans l'ordre inverse : le vert est du côté du mât.",'CI':"Même trio que l'Irlande, dans l'ordre inverse : l'orange est du côté du mât.",'LU':"Son bleu est plus clair que celui des Pays-Bas.",'NL':"Son bleu est plus foncé que celui du Luxembourg.",
'KH':"On y voit le temple d'Angkor Vat.",'LB':"L'arbre est un cèdre.",'BR':"La devise signifie « Ordre et progrès ».",'CY':"On y voit la forme de l'île.",'MZ':"C'est le seul drapeau national où figure un fusil d'assaut moderne.",'CH':"Il est carré dans sa version officielle.",
'VA':"Il est carré dans sa version officielle.",'JP':"Le disque rouge représente le Soleil.",'US':"50 étoiles pour les États, 13 bandes pour les premières colonies.",'CA':"La feuille est celle de l'érable.",'NZ':"Quatre étoiles rouges, là où l'Australie a des étoiles blanches.",
'AU':"Six étoiles blanches, là où la Nouvelle-Zélande en a quatre rouges.",'BT':"On y voit un dragon.",'LK':"On y voit un lion tenant une épée.",'KE':"On y voit un bouclier massaï.",'AL':"On y voit un aigle à deux têtes.",'KR':"Au centre, le taegeuk évoque l'équilibre du yin et du yang.",
'PY':"Son avers et son revers portent des emblèmes différents.",'IN':"La roue bleue est le chakra d'Ashoka.",'GR':"Neuf bandes et une croix.",'IL':"On y voit l'étoile de David.",'TR':"Croissant et étoile blancs sur fond rouge.",'PG':"On y voit un oiseau de paradis.",'KI':"On y voit une frégate au-dessus du soleil levant."}
SUB={'Southeast Europe':"Europe du Sud-Est",'Southern Europe':"Europe du Sud",'Northern Europe':"Europe du Nord",'Western Europe':"Europe de l'Ouest",'Eastern Europe':"Europe de l'Est",'Central Europe':"Europe centrale",'Southern Asia':"Asie du Sud",'Western Asia':"Asie de l'Ouest",'Central Asia':"Asie centrale",'Eastern Asia':"Asie de l'Est",'South-Eastern Asia':"Asie du Sud-Est",'Northern Africa':"Afrique du Nord",'Western Africa':"Afrique de l'Ouest",'Middle Africa':"Afrique centrale",'Eastern Africa':"Afrique de l'Est",'Southern Africa':"Afrique australe",'South America':"Amérique du Sud",'North America':"Amérique du Nord",'Central America':"Amérique centrale",'Caribbean':"Caraïbes",'Melanesia':"Mélanésie",'Micronesia':"Micronésie",'Polynesia':"Polynésie",'Australia and New Zealand':"Océanie"}
out=[]
for c in json.load(open(sys.argv[1])):
    k=c['cca2']
    if not(c['unMember'] or k in('VA','PS')): continue
    cap=None if k in('IL','PS') else CAP.get(k,c['capital'][0])
    out.append(dict(k=k,n=NAMES.get(k,c['translations']['fra']['common']),c=cap,la=round(c['latlng'][0],1),lo=round(c['latlng'][1],1),ra=round((max(c['area'],0)/3.1416)**.5),a=round(c['area']),b=c['borders'],r=c['region'],s=SUB[c['subregion']],cn=NOTE.get(k),fn=FN.get(k)))
assert len(out)==195,len(out)
NV={};DEP={}
def nums(t):
    r=set()
    for x in t.split():
        u=x.split('-');r|=set(range(int(u[0]),int(u[-1])+1)) if u[0].isdigit() else {x}
    return r
for l in (D/'niveaux.txt').read_text().splitlines():
    if l[0]=='#':continue
    k,*v=l.split('|')
    if '>' in k:
        a,b=k.split('>')
        for i in nums(v[0]):DEP[a,i]=b
    else:NV[k]=[nums(x) for x in v]
assert not(NV['pays1'][0]&NV['pays2'][0]) and NV['pays1'][0]|NV['pays2'][0]<={o['k'] for o in out}
for o in out:
    k=o['k'];o['v']=1 if k in NV['pays0'][0] else 2 if k in NV['pays1'][0]|NV['moyens'][0] else 3 if k in NV['pays2'][0] else 4
    vc=1 if k in NV['capitales0'][0] else 2 if k in NV['capitales1'][0] else 3 if k in NV['capitales2'][0] else max(o['v'],2)
    if vc!=o['v']:o['vc']=vc
Q=[]
for t,f in dict(hist='histoire',sci='sciences',art='arts',geo='geographie',loi='loisirs').items():
    for i,l in enumerate((D/f'{f}.txt').read_text().splitlines(),1):
        p=l.split('|');assert len(p)==6 and len(set(p[1:5]))==4,l
        Q.append(dict(id=f'{t}{i}',t=DEP.get((t,i),t),v=2 if i in NV[t][0] else 3 if i in NV[t][1] else 1,q=p[0],o=p[1:5],x=p[5]))
CAT=[l.split('|')[:2] for l in (D/'categories.txt').read_text().splitlines() if l[0]!='#']
for l in (D/'openquizzdb.tsv').read_text().splitlines():
    i,t,v,s,q,*o=l.split('\t');x=o.pop() if len(o)>4 else ''
    assert len(o)==4,l
    Q.append({k:w for k,w in dict(id=i,t=t,v=int(v),s=s,q=q,o=o,x=x).items() if w})
lis=lambda f:{x for l in (D/f).read_text().splitlines() if l[:1]!='#' for x in l.split()}
EX=lis('exclues.txt');FA=lis('faciles-ids.txt');Q=[q for q in Q if q['id'] not in EX]
assert FA<={q['id'] for q in Q},FA-{q['id'] for q in Q}
for q in Q:q['v']=1 if q['id'] in FA else q['v']+1
nz=collections.Counter()
for l in (D/'faciles.txt').read_text().splitlines():
    if l[0]=='#':continue
    p=l.split('|');assert len(p)==7 and len(set(p[2:6]))==4,l
    nz[p[0]]+=1;Q.append(dict(id=f'z{p[0]}{nz[p[0]]}',t=p[0],v=1,q=p[1],o=p[2:6],x=p[6]))
for l in (D/'nouvelles.txt').read_text().splitlines():
    if l[0]=='#':continue
    p=l.split('|');assert len(p)==8 and len(set(p[3:7]))==4,l
    nz['n'+p[0]]+=1;Q.append(dict(id=f"n{p[0]}{nz['n'+p[0]]}",t=p[0],v=int(p[1]),q=p[2],o=p[3:7],x=p[7]))
VERS={i:l.split('|')[0] for l in (D/'deplacees.txt').read_text().splitlines() if l[0]!='#' for i in l.split('|')[1].split()}
TR=lis('triviales.txt');assert TR|set(VERS)<={q['id'] for q in Q},(TR|set(VERS))-{q['id'] for q in Q}
Q=[q for q in Q if q['id'] not in TR]
for q in Q:q['t']=VERS.get(q['id'],q['t'])
# Autres formats : f = 'ordre' (o : éléments dans le bon ordre) ou 'paires' (o : [gauche, droite])
for f,fic in(('ordre','ordres'),('paires','paires')):
    for l in (D/f'{fic}.txt').read_text().splitlines():
        if l[0]=='#':continue
        t,v,q,o,x=l.split('|');o=o.split(';');assert len(o)==4,l
        if f=='paires':o=[a.split('=') for a in o];assert all(len(a)==2 for a in o) and len({a[1] for a in o})==4,l
        nz[f+t]+=1;Q.append({k:w for k,w in dict(id=f'{f[0]}_{t}{nz[f+t]}',t=t,v=int(v),f=f,q=q,o=o,x=x).items() if w})
for l in (D/'familles.txt').read_text().splitlines():
    if l[0]=='#':continue
    t,v,q,o,w,x=l.split('|');o=o.split(';');w=w.split(';');assert len(o)>3 and len(w)>3 and len(set(o+w))==len(o+w),l
    nz['i'+t]+=1;Q.append({k:z for k,z in dict(id=f"i_{t}{nz['i'+t]}",t=t,v=int(v),f='famille',q=q,o=o,w=w,x=x).items() if z})
for l in (D/'devinettes.txt').read_text().splitlines():
    if l[0]=='#':continue
    g,v,q,o,var,ind,x=l.split('|');assert g in('enigme','charade','emoji','qui'),l
    nz['v'+g]+=1;Q.append({k:z for k,z in dict(id=f"v_{g}{nz['v'+g]}",t='dev',g=g,v=int(v),f='devine',q='' if g=='qui' else q,i=q.split(';') if g=='qui' else [ind],o=[o],w=[y for y in var.split(';') if y],x=x).items() if z})
assert len({q['id'] for q in Q})==len(Q) and {q['t'] for q in Q}<={k for k,_ in CAT}|{'dev'}
norm=lambda t:unicodedata.normalize('NFD',t.replace('Œ','Oe').replace('œ','oe')).encode('ascii','ignore').decode().upper()
L=[];cur=None
for l in (D/'lettres.txt').read_text().splitlines():
    if l[0]=='#': cur=l[1];i=0;continue
    i+=1;p=l.split('|');assert norm(p[1])[0]==cur and len(p)<=3,l
    L.append(dict(id=f'l{cur}{i}',l=cur,q=p[0],a=p[1],v=p[2].split(';') if len(p)>2 else []))
_c={c['cca3']:c['cca2'] for c in json.load(open(sys.argv[1]))};_k={c['k'] for c in out}
for c in out:c['b']=[_c[x] for x in c['b'] if _c.get(x) in _k]
row=lambda a:'[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in a)+'\n]'
S=D.parent/'public';S.mkdir(exist_ok=True)
for n,a in(('pays',out),('questions',Q),('lettres',L)):(S/f'{n}.json').write_text(row(a))
(S/'categories.json').write_text(row([dict(k=k,n=n) for k,n in CAT]))
c=collections.defaultdict(lambda:[0]*5)
for q in Q:c[q['t']][q['v']]+=1
for k,n in CAT:print(n,c[k][1:],sum(c[k]))
print('pays',[sum(o['v']==i for o in out) for i in(1,2,3,4)],'questions',len(Q))
