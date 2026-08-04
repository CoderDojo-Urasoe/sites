# Design QA: 第3回CoderDojo南城 開催のお知らせ

- source visual truth path:
  - `.codex-design/source-desktop-top.png`
  - `.codex-design/source-mobile-top-exact.png`
  - `.codex-design/source-mobile-content.png`
- implementation screenshot path:
  - `.codex-design/implementation-desktop-top.png`
  - `.codex-design/implementation-mobile-top.png`
  - `.codex-design/implementation-mobile-content.png`
- viewport:
  - Desktop: 1280 × 720
  - Tablet: 768 × 900
  - Mobile: 390 × 844
  - Small mobile: 320 × 700
- state:
  - 記事初期表示
  - モバイルメニュー開閉
  - News一覧の先頭カード

## Full-view comparison evidence

`.codex-design/comparison-mobile-top.png` で、参考ページと実装ページの上部を同じ390 × 844の表示領域で比較した。

参考ページの情報階層（戻る導線、記事名、日付・カテゴリ、導入文）を保ちつつ、実装ページは既存のCoderDojo浦添サイトのナビゲーション、明るい配色、写真付き記事レイアウトへ意図的に合わせている。記事タイトル、開催日、対象イベントは一致し、横方向のはみ出しはない。

## Focused region comparison evidence

`.codex-design/comparison-mobile-content.png` で、持ち物・推奨環境と自主性に関する説明を比較した。

参考ページの主要情報を既存サイトのカード構造へ整理しており、モバイルでも見出し・本文の階層が維持される。申込みフォームは既存記事のパターンに合わせて外部フォームを開くボタンとし、LINEと公式案内ページへの導線も追加した。

## Required fidelity surfaces

- Fonts and typography: 既存サイトのInter / Noto Sans JP構成を維持。デスクトップ36px、モバイル28.8pxの見出しで欠けや不自然な省略はない。
- Spacing and layout rhythm: 既存の900px記事幅、カード余白、見出し間隔を踏襲。390pxと320pxでは開催概要を1列化し、横スクロールは発生しない。
- Colors and visual tokens: 既存の背景色、本文色、青の主色、コーラルの参加募集タグを使用。参考ページの濃紺・オレンジ配色は、既存サイトとの一貫性を優先して移植していない。
- Image quality and asset fidelity: 既存サイト内の実写素材を使用。デスクトップとモバイルで自然にトリミングされ、破損画像はない。
- Copy and content: 開催日時、対象、参加費、会場、持ち物、主催・共催・協力、楽しみ方、講義形式ではない注意事項、申込み、LINE案内を反映。表記ゆれと「1時間」の誤記は自然な表現へ修正した。
- Interactions and accessibility: モバイルメニューの開閉を確認。メニューボタンを可視化し、外部リンクには `target="_blank"` と `rel="noopener noreferrer"` を設定。画像に代替テキストを設定。主要CTAは390pxで56px以上の高さを確保した。

## Findings

P0、P1、P2の指摘なし。

外部のGoogleフォームとLINEは、送信や参加操作を行わず、リンク先URLと操作可能なCTAであることまで確認した。

## Patches made

- 既存記事テンプレートを使って第3回CoderDojo南城のお知らせページを追加。
- 開催概要を560px以下で1列化。
- 既存CSS変数の不整合で透明になっていたモバイルメニュー線を、このページ内で可視化。
- News一覧の2026年先頭に記事カードを追加。

## Implementation checklist

- [x] デスクトップ表示
- [x] 768px表示
- [x] 390px表示
- [x] 320px表示
- [x] モバイルメニュー開閉
- [x] 画像読み込み
- [x] 記事リンクと外部リンク
- [x] News一覧への掲載

## Follow-up polish

なし。

final result: passed
