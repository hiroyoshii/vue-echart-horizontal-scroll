# vue-echart-horizonscroll

## Overview

Vue 3 + ECharts で、横スクロールしながら遅延読み込みする棒グラフサンプル

## Reference

- vue-echarts
	- 機能: 棒グラフ描画、`dataZoom` による横方向の表示範囲制御
	- 使い方: `option` に `xAxis` / `series` / `dataZoom` を定義して `dispatchAction({ type: 'dataZoom', ... })` で表示範囲を更新
	- Link:
		- dataZoom 概要: https://echarts.apache.org/handbook/en/concepts/axis/#datazoom
		- dataZoom オプション: https://echarts.apache.org/en/option.html#dataZoom
		- dispatchAction: https://echarts.apache.org/en/api.html#echartsInstance.dispatchAction

- 本プロジェクトでの `dataZoom` 利用概要（目的に対する実装）
	- 初期ロード: 先に一部データだけ描画（全件を一度に描画しない）
	- 追加入力トリガー: `@datazoom` で終端 index を監視し、末尾近傍なら次チャンクを遅延ロード
	- 表示範囲維持: 読み込み後に `dispatchAction({ type: 'dataZoom', startValue, endValue })` で表示本数を維持
	- ロード中表示: `isBusy` を `true` にしてチャート上にオーバーレイ（`ロード中...`）を表示し、読み込み完了で解除
	- 多重実行防止: `isLoading` / `isZoomDelaying` フラグで連続発火時の重複ロードを抑止

