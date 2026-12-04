"""Validate original QuranEnc databases against canonical Tanzil references and export verbatim translations."""
import hashlib
import json
import pathlib
import sqlite3

ROOT = pathlib.Path(__file__).resolve().parents[2]
PINS = {
    "english_rwwad": ("en", "1.0.21", "9ec339776c3a2bdab7dbd922d99ffd14a9e0699d62fca98741207ae73916524a"),
    "french_rashid": ("fr", "1.0.3", "1c8d1f66f3ab8d708ba84db79b8c069dede23a3e40fff253d3ca14deafba87bf"),
}

def validate_rows(rows, canonical):
    if len(rows) != len(canonical):
        raise ValueError("Translation row count mismatch")
    records = []
    ids = set()
    for row, expected in zip(rows, canonical):
        source_id, sura, aya, translation, footnotes = row
        if type(source_id) is not int or source_id in ids:
            raise ValueError("Invalid or duplicate translation source ID")
        ids.add(source_id)
        if type(sura) is not int or type(aya) is not int or f"{sura}:{aya}" != expected:
            raise ValueError("Canonical translation reference mismatch: " + expected)
        if not isinstance(translation, str) or not translation.strip():
            raise ValueError("Missing translation: " + expected)
        if footnotes is not None and not isinstance(footnotes, str):
            raise ValueError("Invalid footnotes: " + expected)
        records.append({"id": expected, "sourceId": source_id, "translation": translation, "footnotes": footnotes})
    return records

def main():
    arabic = json.loads((ROOT / "data/quran/generated/tanzil-arabic-v1.1.json").read_text(encoding="utf-8"))
    canonical = [a["id"] for a in arabic["ayahs"]]
    if len(canonical) != 6236 or len(set(canonical)) != 6236 or canonical[0] != "1:1" or canonical[-1] != "114:6":
        raise ValueError("Invalid Arabic reference corpus")
    generated = []
    for key, (language, version, pin) in PINS.items():
        manifest = json.loads((ROOT / "data/quran/manifests" / (key + ".manifest.json")).read_text(encoding="utf-8"))
        source = ROOT / "data/quran/sources/quranenc" / (key + ".sqlite")
        data = source.read_bytes()
        if hashlib.sha256(data).hexdigest() != pin or manifest["sha256"] != pin or manifest["byteLength"] != len(data):
            raise ValueError("Source hash or size mismatch: " + key)
        edition = manifest["edition"]
        if edition["key"] != key or edition["version"] != version or edition["language_iso_code"] != language:
            raise ValueError("Edition provenance mismatch")
        with sqlite3.connect(source.as_uri() + "?mode=ro", uri=True) as db:
            db.execute("PRAGMA trusted_schema=OFF")
            if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise ValueError("SQLite integrity check failed")
            rows = db.execute("SELECT id, sura, aya, translation, footnotes FROM translations ORDER BY sura, aya").fetchall()
        records = validate_rows(rows, canonical)
        bundle = {"schemaVersion": 1, "source": manifest, "records": records}
        encoded = (json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
        decoded = json.loads(encoded)
        if decoded["records"] != records:
            raise ValueError("Serialization changed translation data")
        generated.append((key, encoded))
        print(json.dumps({"key":key,"version":version,"records":len(records),"nonemptyFootnotes":sum(bool(r["footnotes"]) for r in records),"sha256":hashlib.sha256(encoded).hexdigest()}))
    for key, encoded in generated:
        output = ROOT / "data/quran/generated" / (key + ".json")
        if output.exists() and output.read_bytes() != encoded:
            raise ValueError("Existing generated output differs; review update")
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(encoded)

if __name__ == "__main__":
    main()
