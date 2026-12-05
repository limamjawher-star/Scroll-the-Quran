"""Download QuranEnc publisher-provided SQLite editions, retain bytes and inspect schema.
No translation extraction or UI activation is performed until schema and provenance are reviewed.
"""
import hashlib
import json
import pathlib
import sqlite3
import urllib.request
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[2]
EDITIONS = {"en": "english_rwwad", "fr": "french_rashid"}
MAX_BYTES = 30 * 1024 * 1024

def fetch(url, limit=MAX_BYTES):
    p = urlsplit(url)
    if p.scheme != "https" or p.hostname != "quranenc.com" or p.port not in (None, 443):
        raise ValueError("Unexpected QuranEnc source URL")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "AYATI content acquisition/1.0"}), timeout=30) as response:
        final = urlsplit(response.geturl())
        if final.scheme != "https" or final.hostname != "quranenc.com":
            raise ValueError("Unexpected redirect")
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError("Response exceeds byte budget")
        return data

def edition_info(language, key):
    url = f"https://quranenc.com/api/v1/translations/list/{language}?localization=en"
    listing = json.loads(fetch(url, 2 * 1024 * 1024))
    matches = [item for item in listing["translations"] if item["key"] == key]
    if len(matches) != 1:
        raise ValueError("Edition not uniquely listed")
    item = matches[0]
    if item.get("language_iso_code") != language or not item.get("version") or not item.get("title") or not item.get("description"):
        raise ValueError("Missing edition provenance")
    return url, item

def schema(path):
    with sqlite3.connect(path.as_uri() + "?mode=ro", uri=True) as db:
        db.execute("PRAGMA trusted_schema=OFF")
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("SQLite integrity check failed")
        out = []
        for name, ddl in db.execute("SELECT name, sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
            quoted = '"' + name.replace('"', '""') + '"'
            cols = [row[1] for row in db.execute("PRAGMA table_info(" + quoted + ")")]
            count = db.execute("SELECT count(*) FROM " + quoted).fetchone()[0]
            out.append({"name": name, "columns": cols, "rows": count, "schema": ddl})
        return out

def main():
    staged = []
    for language, key in EDITIONS.items():
        list_url, info = edition_info(language, key)
        url = info.get("database_uncompressed_url")
        if not isinstance(url, str):
            raise ValueError("Publisher does not list an uncompressed database for " + key)
        data = fetch(url)
        if not data.startswith(b"SQLite format 3\x00"):
            raise ValueError("Not a SQLite database")
        _, after = edition_info(language, key)
        if any(info.get(k) != after.get(k) for k in ("version", "last_update", "database_uncompressed_url")):
            raise ValueError("Edition changed during acquisition")
        digest = hashlib.sha256(data).hexdigest()
        source = ROOT / "data/quran/sources/quranenc" / (key + ".sqlite")
        manifest = ROOT / "data/quran/manifests" / (key + ".manifest.json")
        source.parent.mkdir(parents=True, exist_ok=True)
        if source.exists():
            if source.read_bytes() != data:
                raise ValueError("Existing source differs; use a reviewed version update")
        else:
            with source.open("xb") as f:
                f.write(data)
        tables = schema(source)
        report = {"schemaVersion": 1, "provider": "QuranEnc.com", "terms": "https://quranenc.com/en/home/about/conditions", "editionPage": "https://quranenc.com/en/browse/" + key, "listingUrl": list_url, "edition": info, "downloadUrl": url, "sha256": digest, "byteLength": len(data), "tables": tables, "integrityScope": "Official HTTPS acquisition and SQLite integrity check; canonical translation mapping pending"}
        staged.append((manifest, report))
        print(json.dumps({"key": key, "version": info["version"], "title": info["title"], "description": info["description"], "sha256": digest, "tables": tables}, ensure_ascii=False, indent=2))
    for manifest, report in staged:
        manifest.parent.mkdir(parents=True, exist_ok=True)
        serialized = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
        if manifest.exists() and manifest.read_text(encoding="utf-8") != serialized:
            raise ValueError("Existing manifest differs")
        manifest.write_text(serialized, encoding="utf-8")

if __name__ == "__main__":
    main()
