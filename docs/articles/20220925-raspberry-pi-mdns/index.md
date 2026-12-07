---
createdAt: "2022-09-25T00:00:00+09:00"
---

# Raspberry Pi を mDNS に対応させました

Raspberry Pi の名前解決には Bonjour を利用していたが、 Raspberry Pi 上に mDNS を設定するようにした。

## Avahi のインストール

<http://avahi.org/>

```bash
sudo apt install avahi-daemon
```

## ホスト名の解決

Avahi には `hostname.local` という名前を使ってローカルでホスト名を解決する機能がある。

とりあえずホスト名を設定する。 `/etc/hostname` にホスト名を記述して再起動する。

```bash
$ cat /etc/hostname
raspberrypi
```

続いて `/etc/nsswitch.conf` の host 行を修正する。 `resolve` と `dns` の前に `mdns4_minimal` を追記する。が、おそらくデフォルトでそのようになっているはずだ。

```bash
$ cat /etc/nsswitch.conf | grep hosts
hosts:          files mdns4_minimal [NOTFOUND=return] dns
```

## サービスの設定

SSH サービスの設定する。サンプルがあるのでそのままそれを利用する。

```bash
sudo cp /usr/share/doc/avahi-daemon/examples/ssh.service /etc/avahi/services/ssh.service
```

デーモンを再起動する。

```bash
sudo systemctl daemon-reload
sudo systemctl restart avahi-daemon
```

起動しているか確認する。

```bash
sudo systemctl status avahi-daemon
```

## おわり

これで `raspberrypi.local` で SSH できるはずだ。 Samba 等もこのホスト名でいけるはずだ。

## 参考にしたドキュメント

- <https://wiki.archlinux.jp/index.php/Avahi>
