module.exports = {
  rules: {
    "preset-ja-technical-writing": {
      "sentence-length": {
        max: 600,
      },

      "max-kanji-continuous-len": {
        max: 15,
      },

      "no-mix-dearu-desumasu": {
        preferInHeader: "である",
        preferInBody: "である",
        preferInList: "である",
        strict: true,
      },

      "no-exclamation-question-mark": false,

      "ja-no-weak-phrase": false,

      // 「かどうか」とかあるし文章伝わる割と対応しんどいので一旦無効で。
      "no-doubled-joshi": false,

      "ja-no-mixed-period": {
        forceAppendPeriod: true,
      },
    },

    // https://github.com/textlint-ja/textlint-rule-preset-ja-spacing
    "preset-ja-spacing": {
      "ja-space-between-half-and-full-width": {
        space: "always",
      },
      "ja-space-around-code": { before: true, after: true },
      "ja-space-around-link": { before: true, after: true },
    },

    // https://github.com/textlint-ja/textlint-rule-preset-JTF-style
    "preset-jtf-style": {
      // 文体は no-mix-dearu-desumasu が唯一決める。1.1.1.本文 は多数決で敬体を要求し矛盾する指摘を出すため無効化する。
      "1.1.1.本文": false,
      "1.1.3.箇条書き": false,
      // JTF 外来語辞書は「プラットフォーム → プラットホーム」「インタフェース → インターフェイス」
      // のような表記を要求し、一般的な技術文書の表記と合わないため無効のままにする。
      "2.1.5.カタカナ": false,
      "3.1.1.全角文字と半角文字の間": false,
      "4.2.6.ハイフン(-)": false,
      "4.2.7.コロン(：)": false,
      "4.3.1.丸かっこ（）": false,
      "4.3.2.大かっこ［］": false,
      "4.3.7.山かっこ<>": false,
    },

    // https://github.com/proofdict/proofdict/tree/master/packages/@proofdict/textlint-rule-proofdict
    "@proofdict/proofdict": {
      dicts: [
        {
          dictURL: "https://azu.github.io/proof-dictionary/",
          autoUpdateInterval: 1000,
        },
      ],
    },

    // https://github.com/textlint-ja/textlint-rule-preset-ai-writing
    "@textlint-ja/preset-ai-writing": {
      "ai-tech-writing-guideline": {
        severity: "info",
      },
      // 「**ラベル**: 説明」の形の箇条書きを許容するため太字ラベルの検出だけを止める。
      // 装飾絵文字の検出 (ListItem の本文全体を対象にする) は残す。
      "no-ai-list-formatting": { disableBoldListItems: true },
    },
  },
};
