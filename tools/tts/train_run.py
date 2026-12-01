"""piper.train'i kendi kontrol noktası ayarıyla başlatır.

Neden: piper-tts 1.8.0'ın varsayılan geri çağırmalarından biri `val_mos` izler; `--model.mos_metric none`
ile bu değer hiç yazılmadığı için ilk turun sonunda eğitim hata verip durur. Ayrıca varsayılanlar
en iyi 5 + son kontrol noktasını tutar (Drive'da gereksiz yer kaplar).
Bu betik varsayılanların yerine tek bir ModelCheckpoint koyar: her N turda <ckpt-dir>/son.ckpt üzerine yazar.

Kullanım: python tools/tts/train_run.py --ckpt-dir DİZİN [--every 5] fit <piper.train argümanları...>
Devam: ... fit ... --ckpt_path DİZİN/son.ckpt  (başlangıç modeli yeniden yüklenmez, aşağıya bak)
"""
import argparse
import sys

from lightning.pytorch.callbacks import Callback, ModelCheckpoint


class FreeCache(Callback):
    """4 GB GPU'da bellek parçalanmasına karşı (Windows'ta expandable_segments yok): ara ara önbelleği boşalt."""
    def on_train_batch_end(self, trainer, *args):
        if trainer.global_step % 100 == 0:
            import torch
            torch.cuda.empty_cache()

    def on_train_epoch_end(self, trainer, *args):
        import torch
        torch.cuda.empty_cache()

import piper.train.__main__ as piper_main

# Windows'ta DataLoader işçileri bu dosyayı __mp_main__ olarak yeniden içe aktarır; ana koşul olmadan argparse onlarda hata verir.
if __name__ == "__main__":
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("--ckpt-dir", required=True)
    ap.add_argument("--every", type=int, default=5)
    a, rest = ap.parse_known_args()

    piper_main._DEFAULT_CALLBACKS[:] = [
        # save_on_train_epoch_end: doğrulama yalnızca 5 turda bir çalıştığı için kayıt her eğitim turunun sonunda yapılsın
        ModelCheckpoint(dirpath=a.ckpt_dir, filename="son", monitor=None, save_top_k=1,
                        every_n_epochs=a.every, enable_version_counter=False, save_on_train_epoch_end=True),
        FreeCache(),
    ]
    if "--ckpt_path" in rest:
        # Devam ederken kontrol noktasının hparams'ındaki warmstart_ckpt yeniden uygulanmasın: Lightning ağırlıkları
        # kayıttan yükledikten sonra on_fit_start başlangıç modelini (LJ Speech) üzerine kopyalar ve ilerleme kaybolur.
        from piper.train.vits.lightning import VitsModel
        VitsModel._warmstart_from_ckpt = lambda self, path: None
        VitsModel._warmstart_vocoder_from_ckpt = lambda self, path: None

    sys.argv = ["piper.train"] + rest
    piper_main.main()
