# 実写のお手本

- `real-wave.mp4`：ウェーブマシンの横波（学ぶ版のステップ9、探究版のサンプル5）。同梱済み（2026-12-17）。H.264、30 fps、3〜6秒。反射が戻ってくる前の、進行波だけが映る区間にする。
- `real-wave.json`（任意）：長さの目盛りを出すための情報。例：`{"pxPerM": 1600, "width": 1920}`（動画の横幅 1920 画素で、1 m が 1600 画素に写っている）。

撮り方は `docs/learn/06-open-issues.md` の WAVE-L-Q-07 を参照。

## 同梱している実写の作り方

元の動画は iPhone で撮った 1280×720・HEVC・約2.9秒（IMG_7488.mov、黒い紙を背景に、棒の先が明るい木のウェーブマシン）。
波が左から入って右端に届くまで（0.40〜2.15秒）だけを切り出し、反射が戻ってくる前で止めた。装置のまわりだけを切り抜き、明るさとコントラストを上げて棒の先を見やすくした。

```
ffmpeg -i IMG_7488.mov -ss 0.40 -to 2.15 -an \
  -vf "fps=30,crop=940:394:20:198,scale=640:-2,eq=contrast=1.45:brightness=-0.10:saturation=1.3" \
  -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 20 -movflags +faststart real-wave.mp4
```

- 長さの目盛り（cm）はまだ出していない。装置の長さか棒の間隔が分かれば、`real-wave.json` に `pxPerM` と `width`（640）を書き足す。
