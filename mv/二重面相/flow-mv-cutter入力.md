# 二重面相 flow-mv-cutter 入力

`music/flow-mv-cutter.html` をブラウザで開いて、上から順に貼る。各ブロックの中身をそのままコピーすればよい。

## 1. 楽曲

`music/二重面相.wav` を読み込む。

- 総時間が 4:18 になっていることを確かめる
- BPM：推定 187.5 前後になるはず（サビの歌詞が 1.27 秒＝1小節ごとに進むのと合う）。極端に違う値なら 188 に直す

## 2. 曲の雰囲気・展開メモ

※ジャンルは歌詞のメタタグと音量から推した。Suno の Style と違えば書き換える。

```
ジャンル：ダークなオルタナ・ロック／ポップ。重低音のドラムとベース、ヘヴィなブレイクダウンあり
感情のトーン：ダーク、不穏、ミステリアス。皮肉っぽく冷たい前半から、怒りと開き直りの激しい後半へ。最後は静かな余韻
ボーカル：不気味で囁くような女性ボーカル（イントロ・アウトロ）、サビは力強く歌い上げる
盛り上がり：Bメロの終わりで毎回ドラムが抜けて「Who am I?」で一瞬の無音 → サビで一気に解放。2番サビの後にハーフタイムの重いブレイクダウン（攻撃的）。ブリッジ前半はドラムなしの静かな告白、後半から再び立ち上がってラスサビが一番大きい
テーマ：神様の誤植（God made a typo）として生まれた「私」が、白と黒のどちらの箱にも入らず、直されることを拒む。天使の顔と本当の顔、二つの顔
```

## 3. 画風・世界観

日本語欄：

```
古いレコードジャケット風のコラージュ、リソグラフ印刷、フィルムの粒子感、擦れた紙。黒・チャコールグレー・ホットピンクの3色だけ。半写実の女性、天使の光輪、黒い翼、白い石膏像の顔、鏡
```

英語欄（英語プロンプトはこちらが優先される）：

```
dark semi-realistic collage art, distressed vintage vinyl record sleeve texture, risograph print with misregistered ink layers, heavy film grain, scratches and fold creases, strictly limited palette of black, charcoal grey and hot neon pink only, pink used only as an accent for the hidden second self, a woman with a thin white halo and huge torn black wings, one face like a cracked white plaster statue, one face in hot pink, high contrast, moody, no text, no letters
```

## 4. 元画像

`photo/二重面相/二重面相_KV.png` を入れる（ファイル名に「KV」が入っているので、役割は自動で「キービジュアル」になる）。
中身は Midjourney の元ファイルと同じ。

## 5. 歌詞（セクションごと）

見出しの時間は whisper で実測した歌い出し（`lyrics/二重面相.lrc` と同じ）。時間を書いてあるので、その位置に固定される。
※ツールの都合で、Pre-Chorus は「Bメロ」と書く（「Pre-Chorus」と書くとサビ扱いになる）。ブレイクダウンは「間奏」扱いになる。

```
[イントロ 0:00]
Dear God,
Did you mean to make me this way?
Never mind,
I think I'll keep it anyway.

[Aメロ 0:20.5]
いい子の顔なら　もう覚えた
笑う角度も　お辞儀の深さも
鏡の前で微笑む私
鏡の奥で舌を出す私
白く塗って　黒を隠して
綺麗な言葉で蓋をして
はみ出した色を指差して
「それは間違い」と君は笑う
Oh, how beautiful.
Oh, how typical.

[Bメロ 0:45.6]
Correct me, reject me
Erase me, replace me
愛も正義もお好きなように
Perfect, perfect, perfect lie
誰のための Paradise?
Tell me, tell me,
Who am I?

[サビ 0:58.3]
White, black, right, wrong
Pick a box and play along
Saint, sin, fake, real
Who gets to tell me what to feel?
I'm the color you can't define
A little misprint in your grand design
If I'm the flaw in your masterpiece
Don't fix me, don't fix me
Let me be
Oh-oh-oh
I'm beautifully wrong
Oh-oh-oh
That's where I belong

[ポストサビ 1:18.8]
God made a typo
God made a typo
And here I am
God made a typo
I made it art

[Aメロ2 1:28.1]
天使の輪っかに値札がついて
いいねの数だけ光るらしい
善人ごっこは順番待ちで
悪人役だけ空いている
あらまあ　なんて素敵な世界
みんな違って　みんな同じ
自由に生きろと言いながら
自由の形まで決めている
Oh, how wonderful.
Oh, how fictional.

[Bメロ2 1:53.7]
Correct me, reject me
Erase me, replace me
お手本通りに生きたくない
Perfect, perfect, perfect lie
誰が描いた Paradise?
Tell me, tell me,
Who am I?

[サビ2 2:06.4]
White, black, right, wrong
Pick a box and play along
Saint, sin, fake, real
Who gets to tell me what to feel?
I'm the color you can't define
A little misprint in your grand design
If I'm the flaw in your masterpiece
Don't fix me, don't fix me
Let me be
Oh-oh-oh
I'm beautifully wrong
Oh-oh-oh
That's where I belong

[ブレイクダウン 2:28.7]
不良品　規格外
想定外　論外
例外　例外
So fucking what?
表裏　善悪
純白　漆黒
聖人　悪党
Two-faced? Damn right.
Which one's real?
Which one's fake?
Both are mine
Make no mistake
No permission
No correction
No salvation
No perfection
I'm not broken
I'm not holy
I'm not yours
You don't own me

[ブリッジ 2:52.0]
もしも神様がいるのなら
ひとつだけ聞いてもいいですか？
誰かを愛するこの私も
誰かを憎むこの私も
こんなに綺麗な間違いを
どうして消さなきゃいけないの？
Maybe heaven has no room for me
Maybe that's exactly how it should be
I don't need a pair of perfect wings
I just wanna feel everything

[ラスサビ 3:24.8]
White, black, right, wrong
Never cared where I belong
Saint, sin, fake, real
Only I decide what I feel
I'm the color you can't define
A little misprint in your grand design
If I'm the flaw in your masterpiece
Don't fix me, don't fix me
Let me be
Let every color bleed through the lines
Let every mistake come alive
I'd rather be wrong in a world of my own
Than perfectly right in a life not my own
I'm beautifully wrong
That's where I belong

[アウトロ 4:05.9]
Dear God,
Your perfect world looks incomplete
God made a typo
I made it art
Don't fix me.
```

## 5'. 構成表で確かめること

歌詞を貼ると構成表が出る。次の区切りになっているか見る（ずれていたら開始時間を直す）。

| 名前 | 種類 | 開始 | 盛り上がり |
|---|---|---|---|
| イントロ | イントロ | 0:00 | 低（0:00–0:11 は演奏のみ） |
| Aメロ | Aメロ | 0:20.5 | 中 |
| Bメロ | Bメロ | 0:45.6 | 中→高（0:54–0:58 ドラムが抜ける） |
| サビ | サビ | 0:58.3 | 高 |
| ポストサビ | サビ | 1:18.8 | 高 |
| Aメロ2 | Aメロ | 1:28.1 | 中 |
| Bメロ2 | Bメロ | 1:53.7 | 中→高（2:02–2:06 ドラムが抜ける） |
| サビ2 | サビ | 2:06.4 | 高 |
| ブレイクダウン | 間奏 | 2:28.7 | 高（重い） |
| ブリッジ | Cメロ | 2:52.0 | 低（2:52–3:02 ドラムなし）→中 |
| ラスサビ | サビ | 3:24.8 | 最高 |
| アウトロ | アウトロ | 4:05.9 | 低 |

ブリッジは 3:02 からドラムが戻るので、カットを細かくしたいときは「✂ 再生位置で分割」で 3:02 に切る。

## 6. 生成の設定

- 画角：16:9 横（MV本編）。ショートを作るときは別に 9:16 で生成し直す
- プロンプト：併記（英語は Flow に、日本語は確認用）
- 生成したら CSV とテキストを保存して `mv/二重面相/` に置く（Claude がカット表として読む）
