"""Attempt official Al-Muyassar API acquisition only with confirmed publisher catalogue version.
Do not use a third-party tafsir mirror or silently backfill missing commentary.
"""
import hashlib
import json
import pathlib
import re
import runpy
import time
from html.parser import HTMLParser

HERE=pathlib.Path(__file__).resolve().parent
tools=runpy.run_path(str(HERE/"acquire-quranenc.py"))
ROOT,fetch=tools["ROOT"],tools["fetch"]
KEY="arabic_moyassar"
VERSION="1.0.1"
HOME="https://quranenc.com/en/home"
PUBLISHER="King Fahd Complex for Printing the Holy Quran in Madinah"
TITLE="Arabic Language - At-Tafsir Al-Muyassar"
PAGE="https://quranenc.com/en/browse/arabic_moyassar"

class Visible(HTMLParser):
    def __init__(self):
        super().__init__();self.parts=[];self.skip=0
    def handle_starttag(self,tag,attrs):
        if tag in ("script","style"):self.skip+=1
    def handle_endtag(self,tag):
        if tag in ("script","style"):self.skip=max(0,self.skip-1)
    def handle_data(self,data):
        if not self.skip:self.parts.append(data)

def catalogue():
    raw=fetch(HOME,8*1024*1024)
    parser=Visible();parser.feed(raw.decode("utf-8"))
    plain=" ".join(" ".join(parser.parts).split())
    # Edition card's title, immediately preceding version, and named publisher.
    match=re.search(r"V(\d+\.\d+\.\d+)\s+"+re.escape(TITLE)+r"\s+Issued by the "+re.escape(PUBLISHER),plain,re.I)
    if not match or match.group(1)!=VERSION:
        raise ValueError("Official edition card version/publisher could not be confirmed")
    return {"version":VERSION,"title":TITLE,"publisher":PUBLISHER,"catalogueUrl":HOME}

def parse_rows(payload,surah,expected):
    data=json.loads(payload)
    rows=data.get("result")
    if not isinstance(rows,list) or len(rows)!=expected:raise ValueError("Incomplete tafsir chapter "+str(surah))
    out={}
    for n,row in enumerate(rows,1):
        if str(row.get("sura"))!=str(surah) or str(row.get("aya"))!=str(n):raise ValueError("Tafsir reference mismatch")
        text=row.get("translation")
        footnotes=row.get("footnotes")
        if not isinstance(text,str) or not text.strip() or (footnotes is not None and not isinstance(footnotes,str)):
            raise ValueError("Missing commentary or invalid footnotes")
        out[f"{surah}:{n}"]={"translation":text,"footnotes":footnotes}
    return out

def main():
    edition=catalogue()
    arabic=json.loads((ROOT/"data/quran/generated/tanzil-arabic-v1.1.json").read_text(encoding="utf-8"))
    staged=[]
    for s in arabic["surahs"]:
        n=s["number"]
        url=f"https://quranenc.com/api/v1/translation/sura/{KEY}/{n}"
        raw=fetch(url,4*1024*1024)
        records=parse_rows(raw,n,s["ayahCount"])
        staged.append((n,url,raw,records))
        time.sleep(0.25)
    if sum(len(item[3]) for item in staged)!=6236 or len(staged)!=114:raise ValueError("Incomplete corpus")
    if catalogue()!=edition:raise ValueError("Edition changed during import")
    source=ROOT/"data/quran/sources/quranenc/arabic_moyassar"
    out=ROOT/"public/data/study/tafsir/arabic_moyassar"
    manifest={"schemaVersion":1,"key":KEY,"provider":"QuranEnc.com","edition":edition,"editionPage":PAGE,"termsUrl":PAGE,"language":"ar","coverage":6236,"chapters":[{"surah":n,"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"byteLength":len(raw)} for n,url,raw,_ in staged],"scope":"Official catalogue version and complete API canonical reference checks; not independent scholarly review"}
    # Write only after the complete acquisition passes. Never replace reviewed data silently.
    files=[(ROOT/"data/quran/manifests/arabic_moyassar.manifest.json",(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n").encode())]
    for n,url,raw,records in staged:
        files.append((source/f"{n}.json",raw))
        files.append((out/f"{n}.json",(json.dumps({"source":{"key":KEY,"edition":edition,"provider":"QuranEnc.com","editionPage":PAGE,"sha256":hashlib.sha256(raw).hexdigest()},"surah":n,"records":records},ensure_ascii=False,separators=(",",":"))+"\n").encode()))
    if any(p.exists() and p.read_bytes()!=b for p,b in files):raise ValueError("Existing edition differs; review update")
    for p,b in files:
        p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    print("Official Al-Muyassar edition",VERSION,"validated:",len(staged),"chapters, 6236 verses")
if __name__=="__main__":
    main()
