---
createdAt: "2022-09-24T00:00:00+09:00"
---

# Raspberry Pi Zero WH を OTG でセットアップしました

Raspberry Pi Zero WH を買った。

## 作業環境

- Windows 10 Pro

## 実施内容

### microSD に OS を書き込む

いつもどおり Raspberry Pi Imager で microSD に書き込む。 OS は Raspberry Pi OS Lite (32 bit) にした。

SSH を使いたいので、書き込む際に右下の歯車から次の通り詳細設定をする。

- 「SSH を有効にする」にチェック。
  - 「公開鍵認証のみを許可する」を選択し、 authorized_keys を入力。
- 「ユーザ名とパスワードを設定する」にチェック。
  - 任意のユーザ名およびパスワードを入力。

### USB On-The-Go および USB Ethernet / RNDIS Gadget の有効化

書き込んだ microSD を再度マウントさせ、 `config.txt` を開き以下を追記し、 USB OTG (USB On-The-Go) を有効にする。

[USB On-The-Go](https://usb.org/usb-on-the-go) とは、 USB 機器どうしを直接接続する規格だ。

```txt:config.txt
dtoverlay=dwc2
```

続いて `cmdline.txt` 内の `rootwait` 後に以下を追記し、 USB Ethernet / RNDIS Gadget を有効にする。

USB Ethernet / RNDIS Gadget とは、 [Linux-USB Gadget](http://www.linux-usb.org/gadget/) という Linux 上の USB 機器になんらかの機能を追加する仕組みを用いて、 USB でイーサネット的なことができるようにするモノだ。

```txt:cmdline.txt
modules-load=dwc2,g_ether
```

### Bonjour のインストール

Windows 側に Bonjour をインストールする。 Bonjour とは DNS とかそういう設定とかをせず、 IP アドレスへいいかんじにホスト名を割り当てるモノだ。

正直入れなくていいなら入れたくないんだけど、この後 Windows に繋げた Raspberry Pi (の USB Ethernet)の IP が分からなかったので、これで名前解決てきなことをする。

<https://support.apple.com/kb/dl999>

なお Raspberry Pi OS でのデフォルトのホスト名は `raspberrypi` になる。

### Raspberry Pi を Windows に USB で接続する

Raspberry Pi Zero の USB ポート(内側)と Windows の USB を接続する。初回起動でもろもろ動くはずなので 5 分程待つ。

初回起動後、 Windows のデバイスマネージャに `ポート(COM と LPT)` > `USB シリアルデバイス(COM n)` があるはずだ。

### OTP のドライバをインストール

[RPI Driver OTG](https://caron.ws/wp-content/uploads/telechargement/RPI%20Driver%20OTG.zip) をダウンロードし、任意の場所に展開しておく。

`USB シリアルデバイス(COM n)` の右クリックし「ドライバーの更新(P)」を選択し、 RPI Driver OTG をインストールする。

そうすると Windows にはイーサネットアダプタとして認識されるはずだ。デバイスマネージャに `ネットワーク アダプター` > `USB Ethernet/RNDIS Gadget` があるはずだ。

また `コントロール パネル\ネットワークとインターネット\ネットワーク接続` にもイーサネットアダプタが確認できるはずだ。

### SSH 接続してみる

`ssh ユーザ名@raspberrypi.local` で接続できるはずだ。あとはよしなに。

## おわり

よかったね。

## 参考にしたドキュメント

- <https://qiita.com/msquare33/items/dc6fc9098f50d9b9dbf2>
- <https://caron.ws/diy-cartes-microcontroleurs/raspberrypi/pi-zero-otg-ethernet/>
