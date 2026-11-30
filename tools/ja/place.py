import json
R={"by":"ai-author","humanReviewed":False}
# (level, skill, q, options, answer, text/say)
Q=[
("A1","grammar","わたしは がくせい ___。",["です","ます","でした","ですか"],0),
("A1","vocab","「ありがとう」の いみは？",["Thank you","Sorry","Goodbye","Good morning"],0),
("A1","grammar","これ ___ ほん です。",["は","を","に","で"],0),
("A1","vocab","「みず」は なに ですか。",["water","fire","tree","mountain"],0),
("A1","reading","さとうさんは にほんじん です。せんせい です。","さとうさんの しごとは なに ですか。",["せんせい","がくせい","いしゃ","かいしゃいん"],0),
("A1","grammar","まいあさ 七じ ___ おきます。",["に","を","が","と"],0),
("A1","vocab","「いくら ですか」の いみは？",["How much?","Where?","Who?","When?"],0),
("A1","listening","きょうは あめ です。さむい です。","きょうの てんきは？",["あめ","はれ","ゆき","くもり"],0),
("A2","grammar","きのう えいがを ___。",["みました","みます","みません","みて"],0),
("A2","grammar","にほんごを はなす ___ が できます。",["こと","もの","ところ","とき"],0),
("A2","grammar","ほんを よんで ___ ください。",["から","ませんか","に","が"],None),
("A2","vocab","「ちかい」の はんたいは？",["とおい","ふるい","おもい","せまい"],0),
("A2","reading","わたしは あした ともだちと えいがを みに いきます。そのあと レストランで ばんごはんを たべます。","あした なにを しますか。",["えいがを みて ごはんを たべる","かいものを する","しごとを する","うちに いる"],0),
("A2","listening","でんしゃが おくれたので、かいぎに まにあいませんでした。","どうして かいぎに まにあいませんでしたか。",["でんしゃが おくれたから","ねぼうしたから","びょうきだから","みちに まよったから"],0),
("B1","grammar","あめが ふって いる ___、かさを もって いきます。",["ので","のに","けど","ながら"],0),
("B1","grammar","もっと はやく おきれば ___ のに。",["よかった","いい","よく","いいです"],0),
("B1","vocab","「けいけん」の いみは？",["experience","experiment","exam","exercise"],0),
("B1","reading","この みせは ねだんが やすい わりに、りょうりの あじが とても いいので、いつも こんで います。","この みせは どうして こんで いますか。",["やすくて おいしいから","ひろいから","えきに ちかいから","ゆうめいな ひとが いるから"],0),
("B1","listening","しごとが いそがしくて、さいきん ぜんぜん やすめて いません。","はなす ひとは どんな ようすですか。",["ずっと いそがしい","ひまだ","やすみが おおい","びょうきだ"],0),
("B1","grammar","せんせいに ほめ ___ うれしかった です。",["られて","させて","ても","たら"],0),
]
import random
def build(prefix,idx):
    out=[]
    for i,(lv,sk,*r) in enumerate(Q):
        pass
    return out
items=[]
for i,t in enumerate(Q):
    lv,sk=t[0],t[1]
    if sk in("reading","listening"):
        txt,q,opts,ans=t[2],t[3],t[4],t[5] if len(t)>5 else 0
        if sk=="listening": d={"skill":sk,"say":txt,"q":q}
        else: d={"skill":sk,"text":txt,"q":q}
    else:
        q,opts,ans=t[2],t[3],t[4]; d={"skill":sk,"q":q}
    if ans is None: ans=0
    d["level"]=lv
    items.append((d,opts,ans))
def fin(prefix,sel,extra=True):
    out=[]
    for n,(d,opts,ans) in enumerate(sel,1):
        o=opts[:]; rnd=random.Random(f"{prefix}{n}"); c=o[ans]; rnd.shuffle(o)
        e={"id":f"{prefix}{n}", **d, "options":o, "answer":o.index(c)}
        if extra: e.update({"reviewedBy":"ai-author","humanReviewed":False})
        out.append(e)
    return out
# fix item with None answer: replace with clear one
items[10]=({"skill":"grammar","q":"ほんを よんで ___ ください。","level":"A2"},["みて","みます","みた","みない"],0) if False else ({"skill":"grammar","q":"ここで しゃしんを とっても ___ ですか。","level":"A2"},["いい","ない","よく","いく"],0)
# placement.json: 15 questions in level mix
pl=json.load(open('/downloads/lingua/data-src/placement.json'))
pick=[0,1,2,4,5,8,9,10,12,13,14,15,17,18,7]
pl["ja"]=[{k:v for k,v in e.items()} for e in fin("ja-",[items[i] for i in pick],False)]
json.dump(pl,open('/downloads/lingua/data-src/placement.json','w'),ensure_ascii=False,indent=1)
# bank
bk=json.load(open('/downloads/lingua/data-src/placement-bank.json'))
b=[]
for lv in("A1","A2","B1"):
    sel=[x for x in items if x[0]["level"]==lv]
    b+=fin(f"ja-{lv.lower()}-p",sel)
bk["ja"]=b
json.dump(bk,open('/downloads/lingua/data-src/placement-bank.json','w'),ensure_ascii=False,indent=1)
print(len(pl["ja"]),len(b))
