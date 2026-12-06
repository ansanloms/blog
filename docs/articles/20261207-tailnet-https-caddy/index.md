---
createdAt: "2026-12-07T00:00:00+09:00"
---

# Tailscale と Caddy で自宅サーバのサービスに独自ドメインの HTTPS を付けました

自宅サーバで動かしている音楽サーバを、`https://ongaku.example.com` のような独自ドメインの HTTPS で開けるようにしました。インターネットには公開せず、自分の Tailscale ネットワーク (tailnet) に参加している端末からだけ届く構成です。

この記事は構成を決めるまでに考えたことと、その仕組みをまとめたものです。ドメイン・IP アドレス・ホスト名は実際の値から置き換えています。

## 更新履歴

- 2026-12-07: 公開しました。サーバへの反映と動作確認はまだです (「未検証のこと」を参照)。

## 元の状態

自宅サーバは Arch Linux で、Tailscale をホストに入れています。その上で docker compose のスタックをいくつか動かしています。今回の対象は次の 2 つです。

- [Navidrome](https://www.navidrome.org/): 音楽サーバ。Subsonic API を持ち、スマートフォンのアプリからも聴けます。
- [Feishin](https://github.com/jeffvli/feishin): ブラウザで使う Navidrome のクライアント。

どちらも HTTP で、ホストのポート (`4533` と `9180`) に直接公開していました。別のスタックでは、Tailscale のコンテナをサイドカーとして置き、`http://<名前>.<tailnet>.ts.net` で公開しています。

この状態には次の不満がありました。

- HTTP のままです。
- サイドカーの定義がリポジトリごとに同じ形で重複しています。
- ホストの firewall が無効で、各ポートが `0.0.0.0` に開いています。つまり LAN の誰からでも届きます。

## 検討した案

自分だけが使う前提で、次の 3 案を比べました。

| 案                                | 独自ドメイン          | インターネットへの公開 | スマートフォンのアプリ        |
| --------------------------------- | --------------------- | ---------------------- | ----------------------------- |
| Cloudflare Tunnel + Access        | 使える                | する (Access で保護)   | Free プランでは通しにくい     |
| Tailscale + Caddy (DNS-01)        | 使える                | しない                 | 通る (Tailscale を入れた端末) |
| Tailscale serve (`*.ts.net`) 単体 | 使えない (`*.ts.net`) | しない                 | 通る                          |

真ん中の Tailscale + Caddy を採りました。

### Cloudflare Tunnel + Access を採らなかった理由

ドメインを Cloudflare で管理しているので、最初は Cloudflare Tunnel で公開し、Cloudflare Access で自分のメールアドレスだけを通す案を考えました。次の 3 点で見送りました。

#### アプリがログイン画面を越えられない

Access のログインはブラウザの画面で行います。Subsonic API を使うスマートフォンのアプリは、この画面でログインできません。ブラウザ以外のクライアントを Access に許可させる方法は 2 つあります。1 つはサービストークンで、アプリがリクエストにヘッダを付けられる必要があります。もう 1 つは Bypass ポリシーで、その経路の認証そのものを外します。Access の mTLS は Free プランには含まれません ([Mutual TLS authentication](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/mutual-tls-authentication/))。

#### 規約

Cloudflare の [Service-Specific Terms](https://www.cloudflare.com/service-specific-terms-application-services/) の CDN の節は、有料サービスを使わずに音声などの大きいファイルを不釣り合いな割合で配信した場合に、利用を制限できると定めています。個人 1 人の利用で問題になる可能性は低いと思いますが、音楽の配信はこれに当たりえます。

#### CORS

Feishin と Navidrome を別のホスト名で Access の配下に置くと、ブラウザが送る preflight リクエストに Access の Cookie が付かず、403 になります ([CORS](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/cors/))。

### Tailscale serve 単体を採らなかった理由

Tailscale serve で HTTPS を有効にすると、証明書は tailnet の名前 (`*.ts.net`) で発行されます ([Enabling HTTPS](https://tailscale.com/kb/1153/enabling-https))。独自ドメインの証明書を使う方法は、ドキュメントに見当たりませんでした。

## 仕組み

### 独自ドメインで tailnet の中だけに届く理由

DNS に次のレコードを 1 行置きます。

```text
*.example.com.  A  100.x.y.z   (Cloudflare のプロキシは使わない「DNS only」)
```

A レコードはホスト名に IPv4 アドレスを対応付けるレコードです。`100.x.y.z` は、自宅サーバの tailnet 上のアドレスです。

ブラウザで `https://ongaku.example.com` を開いたときの流れは次のとおりです。

```mermaid
sequenceDiagram
    participant T as 端末 (Tailscale あり)
    participant DNS as Cloudflare DNS
    participant C as 自宅サーバの Caddy (:443)
    participant F as Feishin (127.0.0.1:9180)
    T->>DNS: ongaku.example.com の A レコードを問い合わせる
    DNS-->>T: 100.x.y.z
    T->>C: 100.x.y.z:443 へ接続する (Tailscale が WireGuard で暗号化して送る)
    Note over C: ongaku.example.com の証明書で TLS を終端する
    C->>F: リクエストを転送する
    F-->>C: レスポンス
    C-->>T: レスポンス
```

1. 名前解決で `100.x.y.z` が返ります。Cloudflare の役割はここまでで、通信の中身は Cloudflare を通りません。
2. `100.64.0.0/10` は Tailscale が自分のネットワークに使う帯域です ([IP addresses](https://tailscale.com/kb/1033/ip-and-dns-addresses))。インターネット上のルータはこのアドレスへの経路を持ちません。Tailscale を入れていない端末からは、名前を引けても接続できません。
3. 自宅サーバの Caddy が `ongaku.example.com` の証明書で HTTPS を終端し、各サービスへ転送します。

ブラウザが確かめるのは、証明書が `ongaku.example.com` の正規のものかどうかです。接続先が tailnet のアドレスでも、証明書が正しければ警告は出ません。

レコードを `*` (ワイルドカード) にしたのは、サービスを足すたびに DNS を触らずに済むからです。`*` は、個別に定義していない名前にだけ効きます。既存のレコード (たとえば Bluesky のハンドル用の `_atproto` の TXT) とは衝突しません。

### 証明書の取り方 (DNS-01)

Let's Encrypt は、証明書を出す前に申請者がドメインを管理しているかを確かめます。主な確かめ方は 2 つです ([Challenge Types](https://letsencrypt.org/docs/challenge-types/))。

- HTTP-01 では、Let's Encrypt が `http://<ドメイン>/.well-known/acme-challenge/...` を外から取得しに来ます。サーバがインターネットから見えていないと検証に失敗します。
- DNS-01 では `_acme-challenge.<ドメイン>` に指定された TXT レコードを置けば検証が済みます。サーバが外から見えている必要はありません。ワイルドカード証明書も取れます。

今回のサーバは tailnet の中にしかないので、DNS-01 を使います。Caddy に Cloudflare の API トークンを渡しておくと、Caddy が TXT レコードを書き込み、検証が終わると消します。トークンの権限は `Zone.Zone:Read` と `Zone.DNS:Edit` で、対象の zone に絞ります ([caddy-dns/cloudflare](https://github.com/caddy-dns/cloudflare))。

証明書は `*.example.com` のワイルドカード 1 枚にしました。公開の TLS 証明書は Certificate Transparency (CT) ログに記録されます。サービスごとに証明書を取ると、`ongaku.example.com` のような名前がすべて公開のログに残ります。ワイルドカードなら、ログに載るのは `*.example.com` だけです。

## 構成

Caddy を動かすスタックを、新しいリポジトリにまとめました。外からの接続を Caddy が一手に受ければ、各スタックに Tailscale のサイドカーを置く必要はありません。サイドカーの重複を共通化するのではなく、サイドカー自体をなくすことにしました。

```text
自宅サーバ
 ├ tailscaled (ホスト)
 ├ Caddy のスタック (network_mode: host、:443)
 └ 音楽のスタック
    ├ Navidrome  127.0.0.1:4533
    └ Feishin    127.0.0.1:9180
```

### Dockerfile

標準の Caddy のイメージには Cloudflare 用の DNS モジュールが入っていません。公式のイメージの手順に沿って、`xcaddy` でモジュール入りの Caddy をビルドします ([caddy - Docker Hub](https://hub.docker.com/_/caddy))。

```dockerfile
FROM caddy:2.11.9-builder AS builder
RUN xcaddy build --with github.com/caddy-dns/cloudflare@v0.2.4

FROM caddy:2.11.9
COPY --from=builder /usr/bin/caddy /usr/bin/caddy
```

### Caddyfile

```caddyfile
{
	auto_https disable_redirects
	admin off
}

# tailnet のアドレス範囲 (CGNAT と tailscale の IPv6 ULA)。
(tailnet) {
	remote_ip 100.64.0.0/10 fd7a:115c:a1e0::/48
}

*.example.com {
	tls {
		dns cloudflare {env.CF_API_TOKEN}
	}

	@ongaku {
		host ongaku.example.com
		import tailnet
	}
	handle @ongaku {
		reverse_proxy 127.0.0.1:9180
	}

	@navidrome {
		host navidrome.example.com
		import tailnet
	}
	handle @navidrome {
		reverse_proxy 127.0.0.1:4533
	}

	# 上記以外は接続を切る。
	handle {
		abort
	}
}
```

- ワイルドカードのサイトに、ホスト名ごとの matcher と `handle` を並べる形は、Caddy のドキュメントの [Wildcard certificates](https://caddyserver.com/docs/caddyfile/patterns#wildcard-certificates) の例に沿っています。
- 各 matcher はホスト名と送信元アドレス (`remote_ip`) の AND です。tailnet の外から来た接続と、知らないホスト名への接続は、最後の `handle { abort }` で切ります。
- `auto_https disable_redirects` で、HTTP から HTTPS へのリダイレクトを止めています。tailnet の中からは最初から `https://` で開くので、`:80` は使いません。`caddy adapt` で変換した設定を見ると、待ち受けは `:443` だけになっていました。
- `admin off` で Caddy の管理 API を止めています。`network_mode: host` で動かすと、認証の無い管理 API (`localhost:2019`) がホストに出ます。そのままでは、ホスト上の別のプロセスが `remote_ip` の制限を外した設定を流し込めます。
- 管理 API を止めたので、設定を変えたときはコンテナを作り直して反映します。

### compose.yaml

```yaml
services:
  caddy:
    build: .
    network_mode: host
    restart: unless-stopped
    environment:
      CF_API_TOKEN: ${CF_API_TOKEN:?CF_API_TOKEN を .env に設定する}
    volumes:
      - type: bind
        source: ./Caddyfile
        target: /etc/caddy/Caddyfile
        read_only: true
      # 証明書と ACME アカウントを保持する。
      - caddy-data:/data
      - caddy-config:/config

volumes:
  caddy-data:
  caddy-config:
```

`/data` には証明書と秘密鍵が入ります。公式のイメージの説明は `/data` をキャッシュとして扱わず永続化するよう求めています ([caddy - Docker Hub](https://hub.docker.com/_/caddy))。

### tailnet のアドレスだけで待ち受けなかった理由

最初は Caddy を tailnet のアドレス (`100.x.y.z:443`) だけで待ち受けさせるつもりでした。そうすれば、LAN からは接続すらできません。

ところが Docker の再起動ポリシーには次の制約があります ([Start containers automatically](https://docs.docker.com/engine/containers/start-containers-automatically/))。

> A restart policy only takes effect after a container starts successfully.

ここで言う「起動に成功した」は、コンテナが 10 秒以上動いた状態を指します。docker の systemd ユニットは tailscaled の起動を待ちません。サーバの再起動直後に tailnet のアドレスがまだ無いと、Caddy は待ち受けに失敗して数秒で終了します。その場合は再起動ポリシーが効かず、Caddy は止まったままになります。

docker の起動を tailscaled の後に回す systemd の drop-in を置く方法もあります。ただ、このサーバにはホストの設定を管理する仕組みが無く、手作業の設定を増やしたくありませんでした。そこで、Caddy は全インターフェースの `:443` で待ち受け、`remote_ip` で tailnet 以外を切る形にしました。代わりに、LAN からも `:443` への接続自体はできます (TLS の後で切られます)。

### 各サービスのポートを閉じる

外からの接続をすべて Caddy で受けるようにしたので、音楽のスタックの公開ポートを `127.0.0.1` に絞りました。

```diff
     ports:
-      - ${NAVIDROME_PORT:-4533}:4533
+      - 127.0.0.1:${NAVIDROME_PORT:-4533}:4533
```

Feishin の `SERVER_URL` (ブラウザが直接アクセスする Navidrome の URL) は `https://navidrome.example.com` に変えます。Feishin のページが HTTPS なので、`http://` のままだと mixed content になる見込みです。

## 気をつけたこと

### Navidrome の送信元アドレスがすべて同じになる

Caddy を経由すると、Navidrome から見た送信元アドレスはすべて同じになります。Navidrome はログインの試行回数を送信元アドレスごとに制限しているので、この制限を全端末で共有することになります。レビューでは、`X-Forwarded-For` を信頼させる設定 `ND_EXTAUTH_TRUSTEDSOURCES` を入れる案が出ました ([Navidrome の設定](https://www.navidrome.org/docs/usage/configuration/options/))。

これは採りませんでした。この設定はリバースプロキシによる認証 (`Remote-User` ヘッダでのログイン) も有効にします。Caddy はクライアントが送ったヘッダをそのまま転送するので、tailnet の端末がヘッダを偽装すれば、任意のユーザでログインできてしまいます。利用者は 1 人なので、試行回数の制限を共有しても実害はほとんどありません。

## 未検証のこと

この記事の時点では、設定ファイルの検証 (`docker build`、`caddy validate`、`caddy adapt`) までしか済んでいません。次の点はサーバに反映してから確かめます。

- 証明書が DNS-01 で取得できること。
- tailnet の端末から `https://ongaku.example.com` が開き、Tailscale を切った端末や LAN の別の端末からは開けないこと。
- サーバを再起動した後に、Caddy が自動で上がること。
- `ss -tlnp` で `:80` が待ち受けていないこと。

確かめたら、この記事に結果を追記します。
