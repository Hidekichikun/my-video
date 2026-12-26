import csv
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import wave

ENGINE_EXE = r"C:\Users\hiden\AppData\Roaming\voicevox\vvpp-engines\VOICEVOX_Engine+074fc39e-678b-4c13-8916-ffca8d505d1d\run.exe"
BASE_URL = "http://127.0.0.1:50021"
TSV_PATH = r"C:\Users\hiden\my-video\src\Aircon\voicevox\readings_with_ids.tsv"
PUBLIC_AUDIO_DIR = r"C:\Users\hiden\my-video\public\audio\aircon"
VOICE_AUDIO_DIR = r"C:\Users\hiden\my-video\voice\aircon"
SPEAKER_ID = 122  # 暁記ミタマ（ノーマル）


def engine_ready() -> bool:
    try:
        with urllib.request.urlopen(f"{BASE_URL}/version", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def main():
    os.makedirs(PUBLIC_AUDIO_DIR, exist_ok=True)
    os.makedirs(VOICE_AUDIO_DIR, exist_ok=True)

    started_proc = None
    if not engine_ready():
        print("Starting VOICEVOX engine...")
        started_proc = subprocess.Popen(
            [ENGINE_EXE, "--host", "127.0.0.1", "--port", "50021"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(90):
            if engine_ready():
                break
            time.sleep(1)
        else:
            print("ERROR: VOICEVOX engine did not start in time.", file=sys.stderr)
            if started_proc:
                started_proc.terminate()
            sys.exit(1)

    try:
        # Verify speaker 122
        with urllib.request.urlopen(f"{BASE_URL}/speakers", timeout=10) as r:
            speakers = json.loads(r.read().decode("utf-8"))
        found_name = None
        for sp in speakers:
            for st in sp.get("styles", []):
                if st.get("id") == SPEAKER_ID:
                    found_name = f"{sp.get('name')} ({st.get('name')})"
        print(f"Verified speaker {SPEAKER_ID}: {found_name}")
        if not found_name:
            raise RuntimeError(f"Speaker ID {SPEAKER_ID} not found!")

        rows = []
        with open(TSV_PATH, "r", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f, delimiter="\t")
            for row in reader:
                rows.append((row["行ID"].strip(), row["読み"].strip(), row["字幕"].strip()))

        print(f"Synthesizing {len(rows)} lines...")
        total_sec = 0.0
        for idx, (line_id, reading, subtitle) in enumerate(rows, 1):
            out_public = os.path.join(PUBLIC_AUDIO_DIR, f"{line_id}.wav")
            out_voice = os.path.join(VOICE_AUDIO_DIR, f"{line_id}.wav")

            q_url = f"{BASE_URL}/audio_query?text={urllib.parse.quote(reading)}&speaker={SPEAKER_ID}"
            req = urllib.request.Request(q_url, method="POST")
            with urllib.request.urlopen(req, timeout=30) as r:
                query = json.loads(r.read().decode("utf-8"))

            # Match Pyramid2 parameters
            query["speedScale"] = 1.15
            query["pitchScale"] = 0.01
            query["intonationScale"] = 1.5
            query["volumeScale"] = 1.0
            query["prePhonemeLength"] = 0.1
            query["postPhonemeLength"] = 0.1

            s_url = f"{BASE_URL}/synthesis?speaker={SPEAKER_ID}"
            s_req = urllib.request.Request(
                s_url,
                data=json.dumps(query).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(s_req, timeout=60) as r:
                wav_bytes = r.read()

            with open(out_public, "wb") as wf:
                wf.write(wav_bytes)
            shutil.copy2(out_public, out_voice)

            with wave.open(out_public, "rb") as w:
                dur = w.getnframes() / float(w.getframerate())
                total_sec += dur

            if idx % 20 == 0 or idx == len(rows):
                print(f"  [{idx}/{len(rows)}] {line_id} ({dur:.2f}s) - total so far: {total_sec:.1f}s")

        print(f"DONE! Generated {len(rows)} WAV files. Total voice duration: {total_sec:.2f}s ({total_sec/60:.2f} min)")
    finally:
        if started_proc:
            print("Stopping VOICEVOX engine...")
            started_proc.terminate()
            try:
                started_proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                started_proc.kill()


if __name__ == "__main__":
    main()
