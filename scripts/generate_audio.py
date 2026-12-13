#!/usr/bin/env python3
"""
Generate real studio-quality Persian MP3 audio explanations for all interactive
topics in audio-manifest.json.
Primary engine: Microsoft Neural Persian Voice (edge-tts: fa-IR-DilaraNeural)
Automatic fallback: gTTS (lang='fa')
Fails the build if any MP3 fails to generate so audio is 100% guaranteed live.
"""
import asyncio
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "audio-manifest.json"
OUT_DIR = ROOT / "audio"
VOICE = "fa-IR-DilaraNeural"
FALLBACK_VOICE = "fa-IR-FaridNeural"


def generate_with_gtts(text: str, out_path: Path) -> bool:
    try:
        from gtts import gTTS
        tts = gTTS(text=text, lang="fa", slow=False)
        tts.save(str(out_path))
        return out_path.exists() and out_path.stat().st_size >= 1500
    except Exception as e:
        print(f"  [gTTS error] {out_path.name}: {e}", file=sys.stderr)
        return False


async def generate_one(sem: asyncio.Semaphore, clip_id: str, text: str) -> tuple[str, bool, str]:
    out_path = OUT_DIR / f"{clip_id}.mp3"
    if out_path.exists() and out_path.stat().st_size >= 2000:
        return clip_id, True, "cached"

    async with sem:
        # 1. Try edge-tts (DilaraNeural, then FaridNeural)
        try:
            import edge_tts
            for voice in (VOICE, FALLBACK_VOICE):
                for attempt in range(2):
                    try:
                        comm = edge_tts.Communicate(text=text, voice=voice, rate="+0%")
                        await comm.save(str(out_path))
                        if out_path.exists() and out_path.stat().st_size >= 1500:
                            return clip_id, True, f"edge-tts:{voice}"
                    except Exception as e:
                        await asyncio.sleep(0.8 * (attempt + 1))
        except Exception:
            pass

        # 2. Automatic fallback to gTTS (Persian)
        loop = asyncio.get_running_loop()
        ok = await loop.run_in_executor(None, generate_with_gtts, text, out_path)
        if ok:
            return clip_id, True, "gTTS:fa"

        return clip_id, False, "FAILED"


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    print(f"Generating {len(manifest)} Persian MP3 audio guides...")

    sem = asyncio.Semaphore(5)
    tasks = [generate_one(sem, cid, txt) for cid, txt in manifest.items()]
    results = await asyncio.gather(*tasks)

    ok_count = 0
    failed = []
    engines = {}
    for cid, ok, eng in results:
        if ok:
            ok_count += 1
            engines[eng] = engines.get(eng, 0) + 1
        else:
            failed.append(cid)

    total_kb = sum(p.stat().st_size for p in OUT_DIR.glob("*.mp3")) / 1024
    print(f"Generated {ok_count}/{len(manifest)} MP3 files ({total_kb:.1f} KB total). Engines: {engines}")
    if failed:
        print(f"ERROR: Failed clips: {failed}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
