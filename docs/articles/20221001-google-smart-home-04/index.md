---
createdAt: "2022-10-01T03:00:00+09:00"
---

# Google Home から自前のスマートリモコンを操作しました - 04. スマートホームアプリの登録

[このまえ](../20221001-google-smart-home-03/index.md) からの続きだ。

## アクション名の設定

任意のアクション名を設定する。

Action Console の対象プロジェクトに遷移し、上記メニューの[Develop]->[Invocation]を選択する。

![Actions](./actions-console-invocation.png)

設定したら右上の[Save]を押下する。

## アクションの登録

実装したインテントを Action Console 上で設定していく。

先ずは Firebase functions を徐にデプロイする。

```bash
npm run fix
firebase deploy
```

`/fulfillment` が function 上にデプロイされた際の URL を確認しておく。

Action Console の対象プロジェクトに遷移し、上記メニューの[Develop]->[Actions]を選択する。

![Actions](./actions-console-actions.png)

|                   | 値                                                    |
| :---------------- | :---------------------------------------------------- |
| Fulfillment URL   | `/fulfillment` が function 上にデプロイされた際の URL |
| Log level control | とりあえず `All`                                      |

他はデフォルトのままにする。

設定したら右上の[Save]を押下する。

## アカウントのリンク

続いて OAuth 2.0 サーバ(今回は Auth0)の情報を Action Console 上で設定していく。

Action Console の対象プロジェクトに遷移し、上記メニューの[Develop]->[Account linking]を選択する。

### OAuth Client Information

![OAuth Client Information](./actions-console-oauth-client-information.png)

次のように設定する。

`Authorization URL` と `Token URL` に関しては Auth0 コンソールの[Applications]->[対象 Application]->[Settings]内の Advanced Settings からも確認できる。

|                                            | 値                                   |
| :----------------------------------------- | :----------------------------------- |
| Client ID issued by your Actions to Google | `[AUTH0_CLIENT_ID]`                  |
| Client secret                              | `[AUTH0_CLIENT_SECRET]`              |
| Authorization URL                          | `https://[AUTH0_DOMAIN]/authorize`   |
| Token URL                                  | `https://[AUTH0_DOMAIN]/oauth/token` |

### Use your app for account linking (optional)

ここはなにも設定せずに次へ。

### Configure your client (optional)

![Configure your client](./actions-console-configure-your-client.png)

認証時に取得できるユーザ情報を指定する。とりあえず以下を設定しておく。実際使うのは openid だけなはずだ。

- openid
- email

ここまで設定したら右上の[Save]を押下する。

## スマートホームアプリを Google Assistant に登録する

作成したスマートホームアプリを自分のアカウントの Google Assistant に関連付ける。

スマートフォンに [Google Home アプリ](https://play.google.com/store/apps/details?id=com.google.android.apps.chromecast.app) をインストールする。

アプリ上の[Settings]を押下する。

![Settings](./home-settings.png)

ページ下部の[Works with Google]を押下する。

![Works with Google](./home-works-with-google.png)

設定したアクション名のアプリがあるはずなので選択する。

![Home Control](./home-home-control.png)

連携処理に進む。[Continue]を押下する。

![Link](./home-link.png)

認証する。 Auth0 上に登録したアカウントでログインする。

![](./home-login.png)

問題なければ設定したデバイスが登録される。

![](./home-add-devices.png)

これで手元の Google Home から虚無にある照明を操作できるようになった。フルフィルメントの設定がとりあえずなので正常には動作しない。

<blockquote class="twitter-tweet" data-theme="dark"><p lang="ja" dir="ltr">進捗です。 <a href="https://t.co/BVm2nxQSqt">pic.twitter.com/BVm2nxQSqt</a></p>&mdash; ansanloms (@ansanloms) <a href="https://twitter.com/ansanloms/status/1594382929429340160?ref_src=twsrc%5Etfw">November 20, 2022</a></blockquote> <script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>

## つづく

次回はフルフィルメントを実装していく。
