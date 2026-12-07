---
createdAt: "2021-05-05T01:00:00+09:00"
updatedAt: "2026-11-17T00:00:00+09:00"
---

# Raspberry Pi 4 に NAS を構築しました(Samba の設定)

[このまえ](../20210504-raspberry-pi-nas-hdd/index.md) のつづきだ。

## 更新履歴

- 2026-11-17: Raspberry Pi 5 (Ubuntu Server 24.04) で組み直したので、[NFS で公開する手順](#nfs-で公開する) を追記した。

## 実施内容

### HDD のマウントまで

[このまえの記事](../20210504-raspberry-pi-nas-hdd/index.md) を見てください。

### Samba のインストール

```bash
sudo apt install samba
```

### Samba の設定ファイルを更新する

```bash
sudo cp -p /etc/samba/smb.conf /etc/samba/smb.conf.20210504
sudo vim /etc/samba/smb.conf
```

ファイル末尾にこのように追記した。

```ini:smb.conf
[media]
comment = nas
path = /mnt/media
public = no
read only = no
browsable = no
force user = ansanloms
```

- `path` : Samba の対象パスを記述する。
- `public` : ゲストアカウントでのログイン可不可を指定する。今回は不可にする。
- `read only` : 読み取り専用にするかだ。今回は no にする。
- `browseable` : ネットワーク上で他の端末から検索できるかを指定する。今回は no にする。
- `force user` : アクセス可能な Samba ユーザを指定する。

### Samba のユーザを作成する

`force user` で指定した通りに Samba のユーザを作成する。 これは Linux のユーザではないが、関連するので先に Linux ユーザが必要だ。

`pdbedit --create` でやっていく。

```bash
$ sudo pdbedit --create ansanloms
new password:
retype new password:
```

作成されたか確認する。

```bash
$ sudo pdbedit --list | grep ansanloms
ansanloms:1000:Ubuntu
```

できた。

### Samba を起動する

起動する。

```bash
sudo systemctl start smbd
```

確認してみる。

```bash
$ ps aux | grep smbd
root        3421  0.5  0.2  58264 20848 ?        Ss   22:18   0:00 /usr/sbin/smbd --foreground --no-process-group
root        3423  0.0  0.0  55848  6160 ?        S    22:18   0:00 /usr/sbin/smbd --foreground --no-process-group
root        3424  0.0  0.0  55848  4700 ?        S    22:18   0:00 /usr/sbin/smbd --foreground --no-process-group
root        3425  0.0  0.1  58264 11872 ?        S    22:18   0:00 /usr/sbin/smbd --foreground --no-process-group
ansanlo+    3428  0.0  0.0   8724   640 pts/0    S+   22:18   0:00 grep --color=auto smbd
```

起動しているようだ。

Ubuntu Server 24.04 では `apt install samba` の時点で smbd が起動していた。

### Windows からアクセスしてみる

エクスプローラから `\\192.168.xx.xx\media` にアクセスする。

資格情報の入力を求められるので Samba で作成したユーザ情報を入力する。

問題なく閲覧、更新できたら成功だ。よかったね。

## NFS で公開する

別の Linux サーバ (Arch Linux) からは NFS でマウントする。そのサーバでは Docker のコンテナから NAS のファイルを読み書きする。NFS ならファイルの所有者 (uid と gid) がそのまま見えるので、コンテナからも扱いやすい。両方のサーバでユーザの uid を揃えておく (今回はどちらも 1000)。

Windows からは引き続き Samba でアクセスする。同じ `/mnt/media` を Samba と NFS の両方で公開する。

### サーバ側 (Raspberry Pi)

NFS サーバをインストールする。

```bash
sudo apt install nfs-kernel-server
```

`/etc/exports` に公開するディレクトリを追記する。公開先はクライアントの IP アドレスだけに絞る。

```bash
sudo vim /etc/exports
```

```conf
/mnt/media 192.168.yy.yy(rw,sync,no_subtree_check)
```

- `rw` : 読み書きを許可する。
- `sync` : 変更がディスクに書き込まれてから応答する。既定値だ。
- `no_subtree_check` : サブツリーのチェックを無効にする。

反映して確認する。

```bash
$ sudo exportfs -a

$ sudo exportfs -v
/mnt/media    	192.168.yy.yy(sync,wdelay,hide,no_subtree_check,sec=sys,rw,secure,root_squash,no_all_squash)
```

`root_squash` が既定で付く。クライアントの root は匿名ユーザとして扱われるので、NAS に書き込むコンテナは `user: "1000:1000"` のように一般ユーザで動かす。

### クライアント側 (Arch Linux)

NFS のクライアントをインストールし、マウント先を作る。

```bash
sudo pacman -S nfs-utils
sudo mkdir -p /mnt/media
```

`/etc/fstab` に追記する。

```bash
sudo vim /etc/fstab
```

```conf
192.168.xx.xx:/mnt/media  /mnt/media  nfs  rw,nofail,x-systemd.automount,x-systemd.mount-timeout=30  0 0
```

- `x-systemd.automount` : 最初にアクセスしたときにマウントする。
- `nofail` : NAS が落ちていてもクライアントの起動を止めない。
- `x-systemd.mount-timeout=30` : マウントの完了を待つ秒数だ。

NFS のバージョンは指定していない。指定しない場合、クライアントは 4.2 から順に下げて、サーバが対応するバージョンを探す。

反映して確認する。

```bash
$ sudo systemctl daemon-reload
$ sudo systemctl restart remote-fs.target

$ ls /mnt/media

$ findmnt /mnt/media
TARGET     SOURCE                  FSTYPE OPTIONS
/mnt/media systemd-1               autofs rw,relatime,fd=89,pgrp=1,timeout=0,minproto=5,maxproto=5,direct,pipe_ino=1086051
/mnt/media 192.168.xx.xx:/mnt/media nfs4   rw,relatime,vers=4.2,rsize=1048576,wsize=1048576,namlen=255,hard,fatal_neterrors=none,proto=tcp,timeo=600,retrans=2,sec=sys,clientaddr=192.168.yy.yy,local_lock=none,addr=192.168.xx.xx
```

NFS 4.2 でマウントできた。`touch` でファイルを作り、所有者が自分のユーザになっていれば完了だ。

## おわり

たのしかった。
