"""Kaggle eğitim defterini üretir: tools/tts/kaggle/ (kaggle_train.ipynb + kernel-metadata.json).
Kullanım: python tools/tts/make_kaggle.py [--self-input]
Gönderme: kaggle kernels push -p tools/tts/kaggle   (Kaggle API anahtarı ~/.kaggle/kaggle.json'da, depoda değil)

Colab'dan farkı: "Save & Run All" ile tarayıcı kapalıyken 12 saate kadar çalışır. Veri her çalışmada HuggingFace'ten
yeniden hazırlanır (~10 dk), böylece yalnızca kontrol noktası taşınır:
  - ilk çalışma: veri seti mihenklabs/tilmiz-tts-baslangic içindeki son.ckpt (yerel 59. tur)
  - sonrakiler: defterin kendi önceki çıktısı (--self-input ile girdi olarak eklenir) → en yüksek turlu son.ckpt
Her turda /kaggle/working/ckpt/son.ckpt yazılır; süre dolmadan eğitim kendisi durur, ONNX'e çevrilir ve
/kaggle/working/ornek/*.wav örnekleri üretilir (Kaggle'da Output sekmesinden dinlenir).
"""
import json
import os
import sys

USER = "mihenklabs"
KERNEL = f"{USER}/tilmiz-tts-egitim"
DATASET = f"{USER}/tilmiz-tts-baslangic"
CELLS = []


def md(s):
    CELLS.append(("markdown", s.strip("\n")))


def code(s):
    CELLS.append(("code", s.strip("\n")))


md("""
# Tilmiz Arapça sesi – Kaggle eğitimi

Piper (VITS, medium) ince ayarı. Veri **ClArTTS** (CC BY 4.0, Kulkarni ve ark., Interspeech 2023), başlangıç Piper
`en_US ljspeech medium` (LJ Speech kamu malı). Kontrol noktası her turda `/kaggle/working/ckpt/son.ckpt`.
Defter `tools/tts/make_kaggle.py` ile üretilir; burada elle değiştirme.
""")

code("""
BATCH = 16
VAL_EVERY = 5
MAX_SEC = 8.0
TRAIN_HOURS = 10.5   # Kaggle 12 saatte keser: kalan sürede ONNX ve örnekler üretilir
import subprocess, os, glob, time
print(subprocess.run(["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv"], capture_output=True, text=True).stdout)
W = "/kaggle/temp"; OUT = "/kaggle/working"
os.makedirs(W, exist_ok=True); os.makedirs(f"{OUT}/ckpt", exist_ok=True)
""")

code("""
!pip -q install "piper-tts[train]==1.8.0" numba pyarrow onnx onnxscript
!rm -rf /kaggle/temp/tilmiz && git clone -q --depth 1 https://github.com/mihenklabs/tilmiz /kaggle/temp/tilmiz
!python /kaggle/temp/tilmiz/tools/tts/patch_mas.py
""")

code("""
# Veri: ClArTTS → 22.050 Hz wav (~10 dk)
B = "https://huggingface.co/datasets/MBZUAI/ClArTTS/resolve/main/data"
os.makedirs(f"{W}/clartts", exist_ok=True)
names = ["test-00000-of-00001"] + [f"train-{i:05d}-of-00026" for i in range(26)]
for n in names:
    subprocess.run(["wget", "-q", "-O", f"{W}/clartts/{n}.parquet", f"{B}/{n}.parquet"], check=True)
subprocess.run(["python", "/kaggle/temp/tilmiz/tools/tts/clartts_prep.py", f"{W}/clartts", f"{W}/data", "--max-sec", str(MAX_SEC)], check=True)
subprocess.run(["rm", "-rf", f"{W}/clartts"])
print(sum(1 for _ in open(f"{W}/data/metadata.csv", encoding="utf-8")), "klip")
""")

code("""
# Devam noktası: girdilerdeki (başlangıç veri seti + bu defterin önceki çıktıları) en yüksek turlu son.ckpt
import torch, shutil
best, best_ep = None, -1
for p in glob.glob("/kaggle/input/**/son.ckpt", recursive=True):
    ep = torch.load(p, map_location="cpu", weights_only=False).get("epoch", -1)
    print(p, "tur", ep)
    if ep > best_ep: best, best_ep = p, ep
for p in glob.glob("/kaggle/input/**/ar_tilmiz-medium.onnx.json", recursive=True):
    shutil.copy(p, f"{OUT}/ar_tilmiz-medium.onnx.json")
if best:
    shutil.copy(best, f"{W}/devam.ckpt")
    start = ["--ckpt_path", f"{W}/devam.ckpt"]
else:
    subprocess.run(["wget", "-q", "-O", f"{W}/lj.ckpt", "https://huggingface.co/datasets/rhasspy/piper-checkpoints/resolve/main/en/en_US/ljspeech/medium/lj-med_1000.ckpt"], check=True)
    ck = torch.load(f"{W}/lj.ckpt", map_location="cpu", weights_only=False)
    torch.save({"state_dict": ck["state_dict"]}, f"{W}/lj.sd.ckpt"); del ck
    start = ["--model.warmstart_ckpt", f"{W}/lj.sd.ckpt"]
print("Başlangıç:", start, "tur", best_ep)
""")

code("""
# Eğitim: TRAIN_HOURS dolunca süreç durdurulur; her turun sonunda son.ckpt yazıldığı için en çok bir tur kaybolur.
# (Lightning max_time kullanılmaz: süre sayacı kontrol noktasına yazılıp devamda hemen durmaya yol açar.)
env = dict(os.environ, PYTORCH_CUDA_ALLOC_CONF="expandable_segments:True", PYTHONIOENCODING="utf-8")
cmd = ["python", "/kaggle/temp/tilmiz/tools/tts/train_run.py", "--ckpt-dir", f"{OUT}/ckpt", "--every", "1", "fit",
  "--data.voice_name", "ar_tilmiz-medium", "--data.csv_path", f"{W}/data/metadata.csv", "--data.audio_dir", f"{W}/data/wav",
  "--data.cache_dir", f"{W}/cache", "--data.config_path", f"{OUT}/ar_tilmiz-medium.onnx.json", "--data.espeak_voice", "ar",
  "--data.batch_size", str(BATCH), "--data.num_workers", "2", "--data.validation_split", "0.02", "--data.num_test_examples", "4",
  "--model.mos_metric", "none", "--trainer.accelerator", "gpu", "--trainer.devices", "1", "--trainer.precision", "16-mixed",
  "--trainer.max_epochs", "5000", "--trainer.check_val_every_n_epoch", str(VAL_EVERY),
  "--trainer.default_root_dir", f"{W}/logs"] + start
log = open(f"{OUT}/train.log", "w", encoding="utf-8")
p = subprocess.Popen(cmd, env=env, stdout=log, stderr=subprocess.STDOUT)
t0 = time.time()
while p.poll() is None and time.time() - t0 < TRAIN_HOURS * 3600:
    time.sleep(60)
if p.poll() is None:
    p.terminate()
    try: p.wait(120)
    except subprocess.TimeoutExpired: p.kill()
log.close()
print(open(f"{OUT}/train.log", encoding="utf-8").read()[-3000:])
""")

code("""
# Dinle: ONNX'e çevir, örnek cümleleri /kaggle/working/ornek altına yaz
import runpy, sys, numpy as np, wave
CK = f"{OUT}/ckpt/son.ckpt"
print("tur:", torch.load(CK, map_location="cpu", weights_only=False)["epoch"])
ONNX = f"{OUT}/ar_tilmiz-medium.onnx"
_e = torch.onnx.export
torch.onnx.export = lambda *a, **k: _e(*a, **{**k, "dynamo": False})
sys.argv = ["export_onnx", "--checkpoint", CK, "--output-file", ONNX]
runpy.run_module("piper.train.export_onnx", run_name="__main__")
from piper import PiperVoice, SynthesisConfig
v = PiperVoice.load(ONNX, config_path=f"{OUT}/ar_tilmiz-medium.onnx.json")
os.makedirs(f"{OUT}/ornek", exist_ok=True)
T = ["مَرْحَبًا", "السَّلَامُ عَلَيْكُمْ", "كِتَابٌ", "أَيْنَ الْمَدْرَسَةُ؟", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ"]
for i, t in enumerate(T):
    a = np.concatenate([c.audio_float_array for c in v.synthesize(t, syn_config=SynthesisConfig(length_scale=1.1))])
    with wave.open(f"{OUT}/ornek/{i+1}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(v.config.sample_rate)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())
print(sorted(os.listdir(f"{OUT}/ornek")))
""")


def cell(kind, src):
    lines = src.split("\n")
    lines = [l + "\n" for l in lines[:-1]] + [lines[-1]]
    c = {"cell_type": kind, "metadata": {}, "source": lines}
    if kind == "code":
        c.update(execution_count=None, outputs=[])
    return c


here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kaggle")
os.makedirs(here, exist_ok=True)
nb = {"nbformat": 4, "nbformat_minor": 4,
      "metadata": {"kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"}, "language_info": {"name": "python"}},
      "cells": [cell(k, s) for k, s in CELLS]}
with open(os.path.join(here, "kaggle_train.ipynb"), "w", encoding="utf-8", newline="\n") as f:
    json.dump(nb, f, ensure_ascii=False, indent=1); f.write("\n")
meta = {"id": KERNEL, "title": "tilmiz-tts-egitim", "code_file": "kaggle_train.ipynb", "language": "python",
        "kernel_type": "notebook", "is_private": True, "enable_gpu": True, "enable_internet": True,
        "machine_shape": "NvidiaTeslaT4", "dataset_sources": [DATASET],
        "kernel_sources": [KERNEL] if "--self-input" in sys.argv else [], "competition_sources": []}
with open(os.path.join(here, "kernel-metadata.json"), "w", encoding="utf-8", newline="\n") as f:
    json.dump(meta, f, ensure_ascii=False, indent=1); f.write("\n")
print("yazıldı:", here, len(CELLS), "hücre")
