"""Acquire a pinned, verbatim Quranic Arabic Corpus v0.4 mirror and package annotations.
The mirror is not an independently authenticated original publisher download.
The original reader text remains Tanzil v1.1; corpus forms are separate Buckwalter annotations.
"""
import hashlib
import json
import pathlib
import re
import urllib.request

ROOT=pathlib.Path(__file__).resolve().parents[2]
URL="https://raw.githubusercontent.com/taziksh/quran-frequencies/079cdc74cd494ec1b35011363288d80cae047c51/data/quranic-corpus-morphology-0.4.txt"
BLOB="b91cec6e95d5e0306550b4aedacc7380dc71152a"
SOURCE=ROOT/"data/quran/sources/corpus/quranic-corpus-morphology-0.4.txt"
OUT=ROOT/"public/data/study/corpus"
MANIFEST=ROOT/"data/quran/manifests/corpus-v0.4.manifest.json"
LIMIT=20*1024*1024

def acquire():
    if SOURCE.exists():
        data=SOURCE.read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=40) as response:
            if response.geturl()!=URL: raise ValueError("Unexpected source redirect")
            data=response.read(LIMIT+1)
    if len(data)>LIMIT or hashlib.sha1(b"blob "+str(len(data)).encode()+b"\x00"+data).hexdigest()!=BLOB:
        raise ValueError("Pinned upstream Git blob mismatch")
    return data

def parse(data, canonical):
    text=data.decode("utf-8")
    header,sep,body=text.partition("LOCATION\tFORM\tTAG\tFEATURES")
    if not sep or not all(x in header for x in ["version 0.4","Copyright (C) 2011 Kais Dukes","GNU General Public License","CHANGING IT IS NOT ALLOWED","Tanzil Quran Text"]):
        raise ValueError("Missing original source notices or schema")
    records={}
    previous=(0,0,0,0)
    segments=0
    words=0
    for line in body.splitlines():
        if not line.strip(): continue
        fields=line.split("\t")
        if len(fields)!=4: raise ValueError("Unexpected corpus row")
        match=re.fullmatch(r"\(([1-9]\d*):([1-9]\d*):([1-9]\d*):([1-9]\d*)\)",fields[0])
        if not match: raise ValueError("Invalid annotation position")
        s,a,w,p=map(int,match.groups())
        ref=f"{s}:{a}"
        if ref not in canonical or (s,a,w,p)<=previous or not all(fields[2:]): raise ValueError(f"Invalid corpus annotation reference: {fields[0]}, previous={previous}, canonical={ref in canonical}, empty columns={[i for i,v in enumerate(fields) if not v]}")
        if (s,a)==previous[:2]:
            if w==previous[2]:
                if p!=previous[3]+1: raise ValueError("Segment gap")
            elif w!=previous[2]+1 or p!=1: raise ValueError("Word gap")
        elif w!=1 or p!=1: raise ValueError("Verse does not start at first word/segment")
        if p==1: words+=1
        records.setdefault(ref,[]).append({"word":w,"segment":p,"form":fields[1],"tag":fields[2],"features":fields[3]})
        previous=(s,a,w,p)
        segments+=1
    if list(records)!=list(canonical) or segments!=128219:
        raise ValueError(f"Unexpected corpus coverage: {len(records)} verses, {segments} segments")
    return header,records,segments,words

def main():
    data=acquire()
    arabic=json.loads((ROOT/"data/quran/generated/tanzil-arabic-v1.1.json").read_text(encoding="utf-8"))
    canonical={a["id"]:a for a in arabic["ayahs"]}
    if len(canonical)!=6236: raise ValueError("Invalid canonical corpus")
    header,records,segments,words=parse(data,canonical)
    manifest={"schemaVersion":1,"source":"Quranic Arabic Corpus","version":"0.4","author":"Kais Dukes","publisherUrl":"https://corpus.quran.com/","licenseUrl":"https://corpus.quran.com/license.jsp","downloadUrl":"https://corpus.quran.com/download/","mirrorUrl":URL,"gitBlob":BLOB,"sha256":hashlib.sha256(data).hexdigest(),"byteLength":len(data),"verses":len(records),"segments":segments,"wordPositions":words,"notice":header,"scope":"Pinned mirror integrity and canonical verse reference coverage; not independent publisher authentication or word alignment to Tanzil v1.1."}
    SOURCE.parent.mkdir(parents=True,exist_ok=True)
    if not SOURCE.exists(): SOURCE.write_bytes(data)
    MANIFEST.parent.mkdir(parents=True,exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    OUT.mkdir(parents=True,exist_ok=True)
    for s in range(1,115):
        payload={"source":manifest,"surah":s,"records":{k:v for k,v in records.items() if k.startswith(f"{s}:")}}
        (OUT/f"{s}.json").write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(json.dumps({k:manifest[k] for k in ["sha256","byteLength","verses","segments","wordPositions"]}))
if __name__=="__main__":
    main()
