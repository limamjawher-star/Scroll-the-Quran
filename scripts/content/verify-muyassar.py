"""Revalidate every committed commentary chapter against pinned raw publisher bytes."""
import hashlib,json,pathlib
root=pathlib.Path(__file__).resolve().parents[2]
def read(p):return json.loads((root/p).read_text(encoding="utf-8"))
m=read("data/quran/manifests/arabic_moyassar.manifest.json")
arabic=read("data/quran/generated/tanzil-arabic-v1.1.json")
assert m["key"]=="arabic_moyassar" and m["edition"]["version"]=="1.0.1"
assert m["edition"]["publisher"]=="King Fahd Complex for Printing the Holy Quran in Madinah"
assert len(m["chapters"])==len(arabic["surahs"])==114
count=0
for chapter,s in zip(m["chapters"],arabic["surahs"]):
 n=s["number"]
 assert chapter["surah"]==n
 raw=(root/f"data/quran/sources/quranenc/arabic_moyassar/{n}.json").read_bytes()
 assert len(raw)==chapter["byteLength"] and hashlib.sha256(raw).hexdigest()==chapter["sha256"]
 rows=json.loads(raw)["result"]
 assert len(rows)==s["ayahCount"]
 records={}
 for i,row in enumerate(rows,1):
  assert str(row["sura"])==str(n) and str(row["aya"])==str(i)
  assert isinstance(row["translation"],str) and row["translation"].strip()
  notes=row.get("footnotes")
  assert notes is None or isinstance(notes,str)
  records[f"{n}:{i}"]={"translation":row["translation"],"footnotes":notes}
 bundle=read(f"public/data/study/tafsir/arabic_moyassar/{n}.json")
 assert bundle["surah"]==n and bundle["source"]["sha256"]==chapter["sha256"]
 assert bundle["source"]["key"]==m["key"] and bundle["source"]["provider"]==m["provider"] and bundle["source"]["edition"]==m["edition"]
 assert bundle["records"]==records
 count+=len(records)
assert count==m["coverage"]==6236
print("Al-Muyassar: 114 chapters / 6236 commentary records exactly match pinned publisher sources")
