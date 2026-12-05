"""Acquire the official Arabic Al-Mukhtasar edition and preserve the original database."""
import hashlib
import json
import pathlib
import sqlite3
import runpy
HERE = pathlib.Path(__file__).resolve().parent
acquire = runpy.run_path(str(HERE / "acquire-quranenc.py"))
edition_info, fetch, schema, ROOT = (acquire[k] for k in ("edition_info", "fetch", "schema", "ROOT"))
validate_rows = runpy.run_path(str(HERE / "build-quranenc-bundles.py"))["validate_rows"]

KEY = "arabic_mokhtasar"

def tafsir_info():
    for url in ("https://quranenc.com/api/v1/translations/list/ar?localization=ar", "https://quranenc.com/api/v1/translations/list?localization=en"):
        listing = json.loads(fetch(url, 4 * 1024 * 1024))
        items = listing["translations"]
        print("Publisher Arabic edition keys:", [i.get("key") for i in items if i.get("language_iso_code") == "ar"])
        matches = [i for i in items if i.get("key") == KEY]
        if len(matches) == 1:
            info = matches[0]
            if info.get("language_iso_code") != "ar" or not info.get("version") or not info.get("title") or not info.get("description"):
                raise ValueError("Incomplete tafsir edition provenance")
            return url, info
    raise ValueError("Official catalogue does not uniquely list the requested tafsir")

def main():
    source = ROOT / "data/quran/sources/quranenc" / (KEY + ".sqlite")
    manifest = ROOT / "data/quran/manifests" / (KEY + ".manifest.json")
    output = ROOT / "data/quran/generated" / (KEY + ".json")
    if source.exists() != manifest.exists():
        raise ValueError("Incomplete existing source; review before update")
    if source.exists():
        data = source.read_bytes()
        report = json.loads(manifest.read_text(encoding="utf-8"))
        if hashlib.sha256(data).hexdigest() != report["sha256"] or len(data) != report["byteLength"]:
            raise ValueError("Pinned source mismatch")
    else:
        list_url, info = tafsir_info()
        url = info["database_uncompressed_url"]
        data = fetch(url)
        if not data.startswith(b"SQLite format 3\x00"):
            raise ValueError("Invalid SQLite file")
        _, after = tafsir_info()
        if any(info.get(k) != after.get(k) for k in ("version", "last_update", "database_uncompressed_url")):
            raise ValueError("Edition changed during acquisition")
        source.parent.mkdir(parents=True, exist_ok=True)
        source.write_bytes(data)
        report = {"schemaVersion":1,"provider":"QuranEnc.com","terms":"https://quranenc.com/en/browse/arabic_mokhtasar","editionPage":"https://quranenc.com/en/browse/arabic_mokhtasar","listingUrl":list_url,"edition":info,"downloadUrl":url,"sha256":hashlib.sha256(data).hexdigest(),"byteLength":len(data),"tables":schema(source),"integrityScope":"Official publisher acquisition, SQLite integrity and canonical reference checks"}
    if report["edition"]["key"] != KEY or report["edition"]["language_iso_code"] != "ar":
        raise ValueError("Wrong edition")
    canonical = [a["id"] for a in json.loads((ROOT / "data/quran/generated/tanzil-arabic-v1.1.json").read_text(encoding="utf-8"))["ayahs"]]
    if len(canonical) != 6236 or len(set(canonical)) != 6236:
        raise ValueError("Invalid canonical corpus")
    with sqlite3.connect(source.as_uri()+"?mode=ro",uri=True) as db:
        db.execute("PRAGMA trusted_schema=OFF")
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("SQLite integrity failure")
        rows = db.execute("SELECT id,sura,aya,translation,footnotes FROM translations ORDER BY sura,aya").fetchall()
    records = validate_rows(rows,canonical)
    encoded = (json.dumps({"schemaVersion":1,"source":report,"records":records},ensure_ascii=False,separators=(",",":"))+"\n").encode("utf-8")
    if json.loads(encoded)["records"] != records:
        raise ValueError("Serialization changed content")
    if output.exists() and output.read_bytes() != encoded:
        raise ValueError("Generated content mismatch")
    manifest.parent.mkdir(parents=True,exist_ok=True)
    output.parent.mkdir(parents=True,exist_ok=True)
    if not manifest.exists():
        manifest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    output.write_bytes(encoded)
    print(json.dumps({"edition":report["edition"]["title"],"version":report["edition"]["version"],"records":len(records),"footnotes":sum(bool(r["footnotes"]) for r in records),"sourceSha256":report["sha256"],"bundleSha256":hashlib.sha256(encoded).hexdigest()},ensure_ascii=False))
if __name__ == "__main__":
    main()
