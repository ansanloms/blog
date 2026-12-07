---
createdAt: "2022-10-01T01:00:00+09:00"
---

# Google Home から自前のスマートリモコンを操作しました - 02. 認証処理

[このまえ](../20221001-google-smart-home-01/index.md) からの続きだ。

## ユーザ認証サーバ構築

<https://developers.google.com/assistant/smarthome/develop/implement-oauth>

スマートホームアクションではユーザ認証機能必要だ。その為には OAuth 2.0 サーバ構築が必要だ。

~~OAuth 知識がゆるふわな為~~かなり面倒なので、認証処理はぜんぶ [Auth0](https://auth0.com) にて用意する。

Auth0 アカウントを作成しておく。

### Tenant の作成

まずは Tenant を作成する。プロジェクトのドメインみたいなやつだ。コンソール左上のメニューから[Create tenant]を選択する。

アカウント作成時にデフォルトで Tenant をつくっているはずなので、それを利用してもいいとおもう。

![Create Tenant](./auth0-create-tenant.png)

- Tenant Domain: これがそのまま認証 URL や token URL 等のドメインになる。
- Region: ホスト先を選択する。
- Environment Tag: 環境を選択する。個人利用だし無料枠内で利用するし、 Development でいいはずだ。

### Application の作成

実際にユーザ認証する OAuth 2.0 アプリケーションを用意する。メニューから[Application]を選択する。

既に規定の Application があるが、[+ Create Application]を押下して別途新たに作成する。もちろん規定の Application を流用してもいいと思う。

![Create Application](./auth0-create-application.png)

- Name: なにかわかりやすい名前。今回は `Smart home Action` にした。
- Choose an application type: `Regular Web Applications` を選択する。

Create を押下で Application が作成される。 Quick Start が表示されるが無視して Setting に移動する。

#### Basic Information

以下を控えておく。

- `Domain`
- `Client ID`
- `Client Secret`

以下[AUTH0_DOMAIN]/[AUTH0_CLIENT_ID]/[AUTH0_CLIENT_SECRET]で提示する。

#### Application Properties

`Application Type` を `Regular Web Applications` にしておく。作成時に選択しているはずなので既に選択されているはずだ。

#### Application URIs

`Allowded Callback URLs` には以下を設定する。カンマ区切り 1 行で指定する。

[PROJECT_ID]には Actions Console 上(ないしは Firebase の) Project ID を指定する。

- [A]`https://[AUTH0_DOMAIN]/userinfo`
- [B]`https://oauth-redirect.googleusercontent.com/r/[PROJECT_ID]`
- [C]`https://oauth-redirect-sandbox.googleusercontent.com/r/[PROJECT_ID]`

[A]は認証したユーザ情報を取得する際に利用する。詳しくは <https://auth0.com/docs/api/authentication#get-user-info> を参照ください。

[B]/[C]は承認リクエストを処理する際に利用する。詳しくは <https://developers.google.com/assistant/smarthome/develop/implement-oauth#implement_your_oauth_20_server> を参照ください。

`Allowed Web Origins` には以下を設定する。カンマ区切り 1 行で指定する。

- `https://oauth-redirect.googleusercontent.com`
- `https://oauth-redirect-sandbox.googleusercontent.com`

ここまでやったら保存する。

### 接続設定

続いて Connecitons タブに移動する。ここでは認証方法を指定する。

デフォルトだと以下が有効になっているはずだ。

- `Username-Password-Authentication` : 自前の username / password で認証する。
- `google-oauth2` : Google アカウントを用いて認証する。

今回はじぶんちの家電を操作するので、自分以外のアカウントは必要ない。

なので `google-oauth2` は無効にし、 `Username-Password-Authentication` のみでやっていく。

### アカウントの追加

アカウントも Auth0 のコンソール上から予め作っておく。外部から追加することはない。

メニューから[User Management]->[Users]を選択し、[+ Create user]から任意のユーザを作っておく。

アカウントが作成されたら、対象アカウントの[Details]内にある[Email]を edit し、 `Set email as Verified` を押下してメールアドレスを承認しておく。

## つづく

ここまでで認証処理を用意した。

次は実際に Home アプリへ Smart Home Action を追加してく。
