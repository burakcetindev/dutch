#!/usr/bin/env python3
"""Build original editorial lessons; no network or private database inputs."""
import json
import re
from pathlib import Path
root = Path('public/data')
known = {w['dutch']: w for file in (root/'lexicon').glob('words-*.json') for w in json.loads(file.read_text())}
starter = json.loads((root/'starter.json').read_text())['vocabulary']
known.update({w['dutch']: w for w in starter})
NOUNS = {'de kassabon','de huurprijs','het voorstel','de borg','het huurcontract','de zorgverzekering','het eigen risico','de opzegtermijn','het standpunt','het uitgangspunt','de haalbaarheid','het misverstand','de aansprakelijkheid','het bezwaarschrift','de tegemoetkoming','de duurzaamheid','de afweging'}
words = {}
for w in starter:
    if not w.get('example',{}).get('en'): continue
    level = w['level'].split('-')[0] if w['level'].split('-')[0] in ['A1','A2','B1','B2'] else 'A1'
    article = re.search(r'^noun[ ,·]+(de|het)\b',w.get('pos',''))
    words[w['dutch']] = {**w, **({'article':article.group(1)} if article else {}),'usage':{'edition':4,'meaning':w['english'],'level':level,'situation':w['categories'][0], 'example':w['example'],'cue':'Say the whole sentence, then change one detail to make it about your day.'}}
for level in ['a1','a2','b1','b2']:
    rows = (Path('data/editorial')/(level+'.tsv')).read_text().splitlines()
    if len(rows) != 40: raise ValueError(f'{level}: expected 40 original situations')
    for row in rows:
        raw, english, topic, situation, nl, en = row.split('|')
        article = raw.split(' ')[0] if raw in NOUNS else None
        dutch = raw.split(' ',1)[1] if article else raw
        existing = known.get(dutch,{})
        cue = f'Learn “{raw}” as a chunk. Cover the Dutch, recall it from the English, then say your own version.'
        if article: cue = f'Keep “{article} {dutch}” together. Recall the article before the noun.'
        words[dutch] = {'id':'situations-'+dutch.replace(' ','-'),'dutch':dutch,'english':english,'pos':'noun' if article else existing.get('pos','expression' if ' ' in dutch else 'word'),'level':level.upper(),'categories':[topic], 'progress':'new','article':article or existing.get('article'),'example':{'nl':nl,'en':en}, 'usage':{'edition':4,'meaning':english,'level':level.upper(),'situation':situation,'example':{'nl':nl,'en':en},'cue':cue},'source':{'id':'woord-situations-1','url':'https://github.com/burakcetindev/dutch/tree/main/data/editorial','license':'CC-BY-4.0','attribution':'Original editorial situations and English translations for Woord. Approximate learning levels.'}}
cues = {
 'voorstellen':'In an introduction: ik stel me voor. For a suggestion: ik stel voor. The context changes the meaning.',
 'overstappen':'A separable verb: ik stap over. Keep the two parts together in your memory.',
 'terugbellen':'Ik bel je terug = I will call you back. Terug moves to the end of this sentence.',
 'afzeggen':'Ik zeg de afspraak af. Recall af with zeggen to remember cancelling.',
 'omruilen':'Ik ruil de trui om. The om goes to the end when the verb is split.',
 'zich zorgen maken':'Change zich to match the person: ik maak me zorgen; jij maakt je zorgen.',
 'zich aanmelden':'At reception: ik meld me aan. In an instruction: u kunt zich aanmelden.',
 'rekening houden met':'Remember the complete pattern: rekening houden met + the person or thing you consider.',
 'in aanmerking komen':'Komen means eligibility here. Keep this chunk apart from in aanmerking nemen (consider).',
 'in aanmerking nemen':'Nemen means consider here. In aanmerking komen means be eligible.',
 'weliswaar':'Often paired with maar: weliswaar klein, maar gezellig. Say both halves together.',
 'enerzijds':'Build a pair: enerzijds ... anderzijds ... = on the one hand ... on the other hand ...',
 'anderzijds':'Pair this with enerzijds to practise a balanced opinion.',
 'naar aanleiding van':'A useful opening for a formal reply: naar aanleiding van uw e-mail ...',
 'op de hoogte blijven':'Remember this as stay informed, rather than translating each word literally.',
 'het hangt ervan af':'Add a follow-up with of or hoe: het hangt ervan af hoe laat we vertrekken.',
 'er zin in hebben':'Use the whole pattern: ik heb er zin in. Er points back to the activity.',
 'het eigen risico':'In health insurance, this is the amount you pay yourself before eligible costs are reimbursed.',
 'de zorgverzekering':'Remember the compound with de verzekering: zorg + verzekering.',
 'tenzij':'Tenzij introduces an exception: we gaan, tenzij het regent = we go unless it rains.'
}
for word in words.values():
    if word['dutch'] in cues: word['usage']['cue'] = cues[word['dutch']]
output = root/'situations' ;output.mkdir(exist_ok=True)
items=list(words.values()); files=[]
for offset in range(0,len(items),100):
    name=f'words-{offset//100+1:02d}.json';files.append(name)
    (output/name).write_text('[\n'+',\n'.join(json.dumps(w,ensure_ascii=False,separators=(',',':')) for w in items[offset:offset+100])+'\n]\n')
manifest={'id':'situations','version':'4','count':len(items),'withExamples':len(items),'withArticles':sum(bool(w.get('article')) for w in items),'files':files,'originalSituations':160,'levels':{level:sum(w['usage']['level']==level for w in items) for level in ['A1','A2','B1','B2']}}
(output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(manifest)
