# JOINTMASTER

スマホを横持ちにして両手で遊ぶブラウザゲームのプロトタイプ（フィクション）。
ジャイロはHTTPSでしか動かないので、GitHub Pagesで開いてください。ホーム画面に追加するとアプリっぽく全画面・横向きで起動します。

## 遊び方

1. **砕く**：8秒間、両手で高速スワイプ
2. **クラッチを作る**：流れる光に合わせて、上・下・上・下…と交互にスワイプしてじゃばら折り（目安は5回）
3. **のせる・広げる**：長押しで紙にのせ、スマホを左右に傾けて均等に広げる
4. **巻く**：両手の親指を紙の下に置き、上へ転がす。ガイドなし・自分のペースで
   - 速く転がす＝きつい（細く張る）、ゆっくり＝ゆるい（太くシワシワ）。左右それぞれの速さが左右の巻き加減になる
   - 左右の進み具合がズレると紙が斜めになって、ジョイントが曲がる
5. **火をつける・吸う**：ライターを下にスワイプして着火、長押しで吸って緑のゾーンで離す（クラッチがきれいだとゾーンが広がる）
6. **逃走**：ドラッグで操作。品種で効果が変わる。食べ物でマンチポイント

操作の説明・矢印は最初の1回だけ出ます。品種選択画面の「操作ガイドをもう一度見る」で再表示できます。

### ポイント

巻きポイント（1000点満点）× ペーパーと品種の倍率 ＝ 巻きスコア

| 項目 | 満点 | 決まり方 |
|---|---|---|
| 粉砕 | 150 | スワイプした量 |
| クラッチ | 120 | 折りの回数・間隔・上下の交互 |
| 太さ | 180 | のせた量（こぼした分は減る） |
| 長さ | 180 | 中身が紙のどこまで広がったか |
| 均一さ | 140 | 中身のムラの少なさ |
| 締まり | 140 | 巻くスピードがちょうどいいか |
| まっすぐ | 90 | 左右の親指のそろい具合 |

逃走スコア＝逃げた秒数 × 25 × 効き目ボーナス × 品種倍率。合計＝巻き＋逃走＋マンチ。

## みんなのランキング（Supabase 無料枠）

サーバーを借りなくても、Supabase の無料プランで全員のスコアを共有できます。

1. https://supabase.com でプロジェクトを作る
2. SQL Editor で次を実行

```sql
create table scores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 12),
  score int not null check (score between 0 and 100000),
  strain text, paper text, grade text, time real,
  created_at timestamptz default now()
);
alter table scores enable row level security;
create policy "誰でも読める" on scores for select using (true);
create policy "誰でも書ける" on scores for insert with check (true);
```

3. Project Settings → API の **Project URL** と **anon public キー** を、`index.html` の `const ONLINE={url:'',key:''};` に入れる

anonキーは公開して大丈夫な鍵ですが、スコアの送信はブラウザから直接行うので、改ざんしようと思えばできます。友だち同士で遊ぶ用と割り切るか、本格的にやるならサーバー側でスコアを検証する仕組みが必要です。

## 写真素材の差し替え（assets/）

`assets/` に下の名前でPNGを置くと自動で差し替わります。置いていないものはコードで生成した絵が使われます。
真上からの正射影（Blenderなら Orthographic カメラ）でレンダーすると見え方を合わせやすいです。

| ファイル名 | 中身 | 推奨サイズ | 備考 |
|---|---|---|---|
| `grinder.png` | 開いたグラインダーを真上から | 1024×1024 | 透過。円の直径＝画像の幅。ゲーム中に回転 |
| `bud.png` | つぼみ1個 | 512×512 | 透過・真上から |
| `lighter.png` | ライター（着火口が上） | 256×512 | 透過 |
| `finger.png` | 指1本（指先が上、爪が見える向き） | 128×512 | 透過。巻くシーンの指全部に使う |
| `pack_<種類>.png` | ペーパーのパッケージ | 900×600 | 透過。選択画面のカード。架空ブランドで |
| `paper_<種類>.png` | 紙の質感 | 512×512 | シームレス |
| `herb.png` / `crutch.png` | 中身／フィルター紙の質感 | 512×512 | シームレス |
| `table.png` | 作業台 | 1024×1024 | シームレス。STEP1〜5の背景 |
| `asphalt.png` `sidewalk.png` `grass.png` `roof.png` | 逃走マップの路面・歩道・公園・屋上 | 512×512 | シームレス・真上から |
| `police.png` | パトカーを真上から（前が右向き） | 240×120 | 透過 |
| `player.png` | 主人公を真上から（前が右向き） | 160×160 | 透過 |

`<種類>` は `hemp` `rice` `mango` `gold` `brown` `clear` `king` `blueberry`。

アプリアイコンは `icon-512.png` `icon-192.png` `apple-touch-icon.png`（差し替え可）。
