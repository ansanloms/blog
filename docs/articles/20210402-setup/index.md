---
createdAt: "2021-04-02T00:00:00+09:00"
---

# PC のセットアップをしました

OS のクリーンインストールをした。

今後の為に PC のセットアップについてまとめようとおもう。

## 環境

Winodws 10 Pro バージョン 20H2 だ。

## かんがえていること

- CLI のうえでやっていきたい。
- ある程度自動化したい。
- あくまで Windows 上でやっていきたい。

## scoop のインストール

<https://scoop.sh/>

scoop を導入する。 Windows 上でパッケージ管理できるすごいやつだ。

公式サイトにある通りインストールする。

```txt
iwr -useb get.scoop.sh | iex
```

### パッケージのインストール

あとはどんどんインストールしていく。基本的に `%USERPROFILE%\scoop\apps` 下にインストールされていく。

```txt
scoop instal git
scoop instal vim-nightly
...
```

インストールできるアプリの設定([Manifest](https://github.com/lukesampson/scoop/wiki/App-Manifests)
という)を纏めた単位を [Bucket](https://github.com/lukesampson/scoop/wiki/Buckets)
といい、公式や有志の方々が用意してくれた Bucket を追加することによりインストールできるアプリが増える。また Manifest
が用意されていないアプリに関しては自分で Bucket を用意したりする。

```txt
scoop bucket add extras
scoop bucket add versions
scoop bucket add nightlies

scoop bucket add pleiades https://github.com/jfut/scoop-pleiades.git
scoop bucket add ansanloms https://github.com/ansanloms/scoop-ansanloms.git
...


scoop install googlechrome-dev
scoop install windows-terminal
scoop install pleiades2020-java-win-full
...
```

これで必要なアプリはあらかた用意ができる。設定した Bucket および Manifest
をメモっておけば次回のセットアップ時もスムーズにアレできてよい。

### パッケージのアンインストールと更新

アンインストールや更新は次のとおりにする。

```txt
scoop uninstall <Manifest>
scoop update <Manifest>
```

`scoop update *` でインストールしているアプリを全て更新する。朝 PC の前に座ったらおもむろに実行したりしなかったりする。

scoop による更新は、基本的に現行インストールされているアプリとは別に新しいバージョンをインストールされる。
`%USERPROFILE%\scoop\apps\<Manifest>` を見ると今までインストールしてきた全てのバージョンが確認できるはずだ。例えば
Android Studio とか容量が大きいアプリとかだと HDD
を切迫する原因になりうるので、任意のタイミングで不要になったバージョンを削除する必要があったりする。

## nyagos のインストール

<https://github.com/zetamatta/nyagos>

基本的に CLI のうえでやっていきたい。けど cmd や PowerShell のうえはちょっとだけつらい。とはいえ Cygwin とか WSL
とかじゃなくて Windows のうえにいたい。たとえば `C:\` てきなドライブレター UNC パスとか見えていたい。

そこで nyagos でやっていく。 UNIX っぽいことができるとてもすごいコマンドラインシェルだ。

scoop の `main` Bucket にある。

```txt
scoop install nyagos
```

## msys2 のインストール

<https://www.msys2.org/>

Windows (nyagos)上でも `find` とか `grep` とかでやっていきたいときもあるので msys2
を導入する。取り急ぎはその為だけにいれるのでそれなら [Gow](https://github.com/bmatzelle/gow)
とかでもいいのだけど、今後それ以上のことに使うつもりなので msys2 を入れる。

scoop で入る。

```txt
scoop install msys2
```

### msys2 の設定

初回起動後に一旦閉じて再度起動する。 Windows 上のホームディレクトリに相乗りしたいので `/etc/fstab` にその旨マウント設定を記述する。

```bash
echo "C:/Users /home" >> /etc/fstab
```

現行の各種パッケージを更新し、取り急ぎ [base-devel](https://packages.msys2.org/group/base-devel)
パッケージグループをインストールする。 base-devel には `grep` や `awk` 、 `sed` 等そういうのがはいっている。

```bash
pacman -Syuu
pacman -S base-devel
```

### nyagos 側の設定

msys2 上に導入した各種コマンドを Windows (nyagos) 上で利用できるようにする。

nyagos の各種設定は `%USERPROFILE%\.nyagos` に記述する。環境変数 `PATH` に msys2 のパスを追加する。

```lua:.nyagos
nyagos.env.path = nyagos.env.path .. ";" .. nyagos.env.homedrive .. nyagos.env.homepath .. "\\scoop\\apps\\msys2\\current\\usr\\bin"
nyagos.env.path = nyagos.env.path .. ";" .. nyagos.env.homedrive .. nyagos.env.homepath .. "\\scoop\\apps\\msys2\\current\\mingw64\\bin"
```

DOS コマンドとバッティングするコマンドはエイリアス設定をする。けどなんかもっといい解決案があるはずだ。

```lua:.nyagos
nyagos.alias.echo = [[~\scoop\apps\msys2\current\usr\bin\echo.exe]]
nyagos.alias.find = [[~\scoop\apps\msys2\current\usr\bin\find.exe]]
```

これで nyagos 上から msys2 上に導入したコマンドが実行できるようになってとてもよい。

### nyagos のプロンプトをいい感じにする

nyagos のプロンプト設定は `%USERPROFILE%\.nyagos` 上の nyagos.prompt
で設定する。自前でどうにかするのもいいが今回は [StarShip](https://starship.rs/) でやっていく。

例によって scoop でインストールできる。

```txt
scoop install starship
```

`%USERPROFILE%\.nyagos` に次の通り追記する。 nyagos を再度起動するとプロンプトがいい感じになる。

```lua:.nyagos
nyagos.prompt = function(this)
  -- ターミナルに表示するタイトル
  -- 取り急ぎカレントディレクトリのパスを表示する
  local title = "NYAGOS - " .. nyagos.getwd():gsub("\\", "/")

  -- プロンプト starship を使う
  local prompt = "\n" .. nyagos.eval("starship prompt 2> nul") .. " "

  return nyagos.default_prompt(prompt, title)
end
```

## おわり

よかったね。
