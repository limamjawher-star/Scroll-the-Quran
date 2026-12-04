"""Sample documented provider mappings and media availability; never persist audio."""
import json
import urllib.request

def get(url, max_bytes, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent":"AYATI verification/1.0", **(headers or {})}),timeout=20) as response:
        return response.headers.get("Content-Type",""),response.read(max_bytes)

def main():
    for reciter in ("ar.alafasy","ar.husary"):
        for ref,number in (("1:1",1),("2:1",8),("2:255",262),("114:6",6236)):
            _, raw=get(f"https://api.alquran.cloud/v1/ayah/{ref}/{reciter}",1024*1024)
            data=json.loads(raw)["data"]
            sura,aya=map(int,ref.split(":"))
            if data["number"]!=number or data["numberInSurah"]!=aya or data["surah"]["number"]!=sura or data["edition"]["identifier"]!=reciter:
                raise ValueError("Audio canonical mapping mismatch")
            expected=f"https://cdn.islamic.network/quran/audio/128/{reciter}/{number}.mp3"
            if expected not in [data.get("audio"),*data.get("audioSecondary",[])]:
                raise ValueError("CDN edition/bitrate does not match provider metadata")
            content_type, first=get(expected,4096,{"Range":"bytes=0-4095"})
            if not content_type.startswith("audio/") or len(first)<16:
                raise ValueError("Unexpected media response")
            print(reciter,ref,number,content_type,"PASS")
if __name__=="__main__":
    main()
