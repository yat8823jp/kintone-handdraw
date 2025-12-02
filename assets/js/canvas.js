/*
 * Canvas 確保
 */

// handdraw.jsの機能をダイアログ内で初期化する関数
function initHandDrawInDialog(dialog, thumbCanvas) {
  const imageCanvas = dialog.querySelector('#imageCanvas');
  const drawCanvas = dialog.querySelector('#drawCanvas');
  const tempCanvas = dialog.querySelector('#tempCanvas');
  const pointerCanvas = dialog.querySelector('#pointerCanvas');
  const BGIMG = '/assets/img/sample.png';

  let mode = 1; // 1:pen 2:eraser
  let imageData;

  const canvas = {
    width: 500,
    height: 350
  };

  const colorFaluse = '#333';
  const undoMax = 10;
  const undoData = [];
  const redoData = [];

  const undoMark = dialog.querySelector('#undoMark');
  const redoMark = dialog.querySelector('#redoMark');
  const clearMark = dialog.querySelector('#clearMark');
  const downloadMark = dialog.querySelector('#downloadMark');
  const brushSizeRange = dialog.querySelector('#brush-size-range');
  const downloadButton = dialog.querySelector('#download');
  const clearButton = dialog.querySelector('#clear');
  const clearModal = dialog.querySelector('#clear-modal');
  const clearConfirmButton = dialog.querySelector('#clearConfirm');
  const undoButton = dialog.querySelector('#undo');
  const redoButton = dialog.querySelector('#redo');

  clearButton.disabled = true;
  undoButton.disabled = true;
  redoButton.disabled = true;

  const ctxs = {
    imageCtx: imageCanvas.getContext('2d'),
    drawCtx: drawCanvas.getContext('2d', { willReadFrequently: true }),
    drawTempCtx: tempCanvas.getContext('2d'),
    pointerCtx: pointerCanvas.getContext('2d')
  };

  let option = {
    holdClick: false,
    brushSize: 4,
    strokeColor: 'rgba(0, 0, 0, 1)',
    startX: 0,
    startY: 0
  };

  let brushSizeChange = (num) => {
    dialog.querySelector('#brush-size').innerHTML = num;
    option.brushSize = num;
  };

  let zoom = () => {
    let displayWidth = drawCanvas.clientWidth;
    let displayHeight = drawCanvas.clientHeight;
    if (drawCanvas.width != displayWidth || drawCanvas.height != displayHeight) {
      imageCanvas.width = displayWidth;
      imageCanvas.height = displayHeight;
      drawCanvas.width = displayWidth;
      drawCanvas.height = displayHeight;
      tempCanvas.width = displayWidth;
      tempCanvas.height = displayHeight;
      pointerCanvas.width = displayWidth;
      pointerCanvas.height = displayHeight;
    }
  };

  let getOffsets = (e) => {
    const rect = e.target.getBoundingClientRect();
    let offsets = { x: 0, y: 0 };
    if (e.touches) {
      offsets.x = Math.floor(e.touches[0].clientX - rect.left);
      offsets.y = Math.floor(e.touches[0].clientY - rect.top);
    } else {
      offsets.x = e.offsetX;
      offsets.y = e.offsetY;
    }
    return offsets;
  };

  let mouseDown = (e) => {
    let offsets = getOffsets(e);
    option.holdClick = true;
    option.startX = offsets.x;
    option.startY = offsets.y;
    redoReset();
    undoStack();
  };

  let touchCheck = (e) => {
    if (e.touches.length <= 1) {
      mouseMove(e);
    } else if (e.touches.length >= 2) {
      return;
    }
  };

  let mouseMove = (e) => {
    pointer(e);
    e.preventDefault();
    if (mode === 1) {
      if (option.holdClick) {
        drawPen(e);
      }
    } else if (mode === 2) {
      pointer(e);
      if (option.holdClick) {
        drawErase(e);
      }
    }
  };

  let mouseUp = (e) => {
    option.holdClick = false;
    if (mode === 1) {
      drawPen(e);
    } else if (mode === 2) {
      drawErase(e);
    }
  };

  let drawPen = (e) => {
    let offsets = getOffsets(e);
    ctxs.drawCtx.lineWidth = option.brushSize;
    ctxs.drawCtx.strokeStyle = option.strokeColor;
    ctxs.drawCtx.lineJoin = 'round';
    ctxs.drawCtx.lineCap = 'round';
    ctxs.drawCtx.globalCompositeOperation = 'source-over';
    ctxs.drawCtx.beginPath();
    ctxs.drawCtx.moveTo(option.startX, option.startY);
    ctxs.drawCtx.lineTo(offsets.x, offsets.y);
    ctxs.drawCtx.stroke();
    ctxs.drawCtx.closePath();
    option.startX = offsets.x;
    option.startY = offsets.y;
    buttonStatusToggle();
  };

  let drawErase = (e) => {
    let offsets = getOffsets(e);
    ctxs.drawCtx.lineWidth = option.brushSize;
    ctxs.drawCtx.strokeStyle = 'rgba(255, 255, 255, 1)';
    ctxs.drawCtx.globalCompositeOperation = 'destination-out';
    ctxs.drawCtx.beginPath();
    ctxs.drawCtx.moveTo(option.startX, option.startY);
    ctxs.drawCtx.lineTo(offsets.x, offsets.y);
    ctxs.drawCtx.stroke();
    ctxs.drawCtx.closePath();
    option.startX = offsets.x;
    option.startY = offsets.y;
  };

  let pointer = (e) => {
    let offsets = getOffsets(e);
    ctxs.pointerCtx.clearRect(0, 0, imageCanvas.width, imageCanvas.height);
    if (mode === 2) {
      ctxs.pointerCtx.strokeStyle = 'rgba(221, 221, 221, 1)';
    } else {
      ctxs.pointerCtx.strokeStyle = option.strokeColor;
    }
    ctxs.pointerCtx.lineWidth = option.brushSize;
    ctxs.pointerCtx.lineCap = 'round';
    ctxs.pointerCtx.beginPath();
    ctxs.pointerCtx.moveTo(offsets.x, offsets.y);
    ctxs.pointerCtx.lineTo(offsets.x, offsets.y);
    ctxs.pointerCtx.stroke();
    ctxs.pointerCtx.closePath();
  };

  let undoStack = () => {
    imageData = ctxs.drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
    if (undoData.length >= undoMax) undoData.shift();
    undoData.push(imageData);
    undoButton.disabled = false;
    undoMark.style.color = '#333';
  };

  let redoStack = () => {
    imageData = ctxs.drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
    if (redoData.length >= undoMax) redoData.shift();
    redoData.push(imageData);
    redoButton.disabled = false;
    redoMark.style.color = '#333';
  };

  let undo = () => {
    if (undoData.length > 0) {
      redoStack();
      ctxs.drawCtx.putImageData(undoData.pop(), 0, 0);
      if (!undoData.length) {
        undoButton.disabled = true;
        undoMark.style.color = null;
      }
    }
    buttonStatusToggle();
  };

  let redo = () => {
    if (redoData.length > 0) {
      undoStack();
      ctxs.drawCtx.putImageData(redoData.pop(), 0, 0);
      if (!redoData.length) {
        redoButton.disabled = true;
        redoMark.style.color = null;
      }
    }
    buttonStatusToggle();
  };

  let redoReset = () => {
    redoData.length = 0;
    redoMark.style.color = null;
  };

  let buttonStatusToggle = () => {
    imageData = ctxs.drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
    const data = imageData.data;
    const dataReduce = data.reduce(function(prev, current, i, arr) { return prev + current; });
    if (dataReduce) {
      clearButton.disabled = false;
      clearMark.style.color = colorFaluse;
      downloadButton.disabled = false;
      downloadMark.style.color = colorFaluse;
      return false;
    } else {
      clearButton.disabled = true;
      clearMark.style.color = null;
      downloadButton.disabled = true;
      downloadMark.style.color = null;
      return true;
    }
  };

  let clear = () => {
    clearModal.showModal();
    clearConfirmButton.onclick = clearConfirm;
  };

  let clearConfirm = () => {
    undoStack();
    ctxs.imageCtx.clearRect(0, 0, imageCanvas.width, imageCanvas.height);
    ctxs.drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    ctxs.pointerCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    buttonStatusToggle();
    clearModal.close();
  };

  let download = (e) => {
    if (buttonStatusToggle()) {
      e.preventDefault();
    } else {
      const mergedCanvas = document.createElement('canvas');
      mergedCanvas.width = drawCanvas.width;
      mergedCanvas.height = drawCanvas.height;
      const mergedCtx = mergedCanvas.getContext('2d');
      mergedCtx.drawImage(imageCanvas, 0, 0);
      mergedCtx.drawImage(drawCanvas, 0, 0);
      const img = mergedCanvas.toDataURL('image/png');
      let date = new Date();
      let timestamp = Math.floor(date.getTime() / 1000);
      downloadButton.download = timestamp + '.png';
      downloadButton.href = img;
    }
  };

  let image = (canvas) => {
    const img = new Image(canvas.width, canvas.height);
    img.src = BGIMG;
    img.addEventListener('load', () => {
      // 背景画像を描画
      ctxs.imageCtx.drawImage(img, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);

      // 元の解像度の描画データがあるかチェック
      const drawData = thumbCanvas ? thumbCanvas.getAttribute('data-draw-data') : null;

      if (drawData) {
        // 元の解像度の描画データを使用して読み込む（画質劣化を防ぐ）
        const drawImg = new Image();
        drawImg.onload = () => {
          zoom(); // まずサイズを確定
          // 元の解像度の描画内容をそのまま描画
          ctxs.drawCtx.drawImage(drawImg, 0, 0, drawImg.width, drawImg.height, 0, 0, drawCanvas.width, drawCanvas.height);
          buttonStatusToggle();
        };
        drawImg.src = drawData;
      } else if (thumbCanvas && thumbCanvas.width > 0 && thumbCanvas.height > 0) {
        // フォールバック: 元の解像度データがない場合のみサムネイルから読み込む
        const thumbCtx = thumbCanvas.getContext('2d');
        const thumbImageData = thumbCtx.getImageData(0, 0, thumbCanvas.width, thumbCanvas.height);

        // サムネイルに描画内容があるかチェック（全て透明でないか）
        const hasThumbContent = thumbImageData.data.some((value, index) => {
          // アルファチャンネルをチェック（4つおき）
          return index % 4 === 3 && value > 0;
        });

        if (hasThumbContent) {
          zoom(); // まずサイズを確定
          // サムネイルの内容をダイアログのサイズに拡大して描画
          ctxs.drawCtx.drawImage(thumbCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height, 0, 0, drawCanvas.width, drawCanvas.height);
          buttonStatusToggle();
        }
      }
    });
  };

  // イベントリスナーの設定
  if (imageCanvas.getContext && drawCanvas.getContext && tempCanvas.getContext && pointerCanvas.getContext) {
    image(canvas);
    pointerCanvas.addEventListener('mousedown', mouseDown);
    pointerCanvas.addEventListener('touchstart', mouseDown);
    pointerCanvas.addEventListener('mousemove', mouseMove);
    pointerCanvas.addEventListener('touchmove', touchCheck);
    pointerCanvas.addEventListener('mouseup', mouseUp);
    pointerCanvas.addEventListener('touchend', (e) => { e.preventDefault(); mouseUp(e); });

    pointerCanvas.addEventListener('mouseout', (e) => {
      ctxs.pointerCtx.clearRect(0, 0, imageCanvas.width, imageCanvas.height);
      if (option.holdClick) mouseUp(e);
    });

    zoom();

    dialog.addEventListener('change', () => {
      const modeInput = dialog.querySelector('input[name="mode"]:checked');
      if (modeInput) {
        mode = Number(modeInput.value);
      }
    });

    brushSizeRange.addEventListener('change', (e) => {
      brushSizeChange(e.target.value);
    });

    undoButton.addEventListener('click', () => undo());
    redoButton.addEventListener('click', () => redo());
    clearButton.addEventListener('click', () => clear());
    downloadButton.addEventListener('click', (e) => download(e));
  }
}

(function () {
  "use strict";

  // canvasとbuttonを生成する関数
  function processDrawingCheckbox(checkbox) {
    // 既に処理済みの場合はスキップ
    if (checkbox.hasAttribute('data-processed')) {
      return;
    }

    // チェックボックスを含むセル（td）を探す
    const cell = checkbox.closest('td');

    if ( cell ) {
      // 処理済みマークを付ける
      checkbox.setAttribute('data-processed', 'true');

      // チェックボックスが入ったセルを非表示にする
      cell.style.display = 'none';

      // 新しいセルを作成
      const newCell = document.createElement('td');

      // canvasタグを作成
      const canvas = document.createElement('canvas');
      canvas.className = 'handDrawThumb';
      canvas.style.width = '100%';
      canvas.style.aspectRatio = '6/4';
      canvas.style.backgroundColor = 'lightgray';

      // 初期サイズを設定（高解像度対応、より大きなサイズで高品質を維持）
      const initialWidth = 200; // 100pxから200pxに拡大して品質向上
      const initialHeight = Math.floor(initialWidth * (4 / 6));
      const dpr = window.devicePixelRatio || 1;
      // より高解像度で描画するため、dprを2倍に（最大4倍まで）
      const qualityMultiplier = Math.min(dpr * 2, 4);
      canvas.width = initialWidth * qualityMultiplier;
      canvas.height = initialHeight * qualityMultiplier;
      canvas.style.width = initialWidth + 'px';
      canvas.style.height = initialHeight + 'px';

      // 表示サイズをdata属性に保存（サイズを維持するため）
      canvas.setAttribute('data-display-width', initialWidth.toString());
      canvas.setAttribute('data-display-height', initialHeight.toString());

      // 高品質な描画設定
      const thumbCtx = canvas.getContext('2d');
      thumbCtx.imageSmoothingEnabled = true;
      thumbCtx.imageSmoothingQuality = 'high';
      thumbCtx.scale(qualityMultiplier, qualityMultiplier);

      //ボタンタグ生成
      const button = document.createElement('button');
      button.className = 'popupButton';
      button.innerHTML = '編集する';
      button.style.display = 'block';

      button.addEventListener('click', () => {
          // ダイアログを作成
          const dialog = document.createElement('dialog');
          dialog.id = 'handDrawDialog';
          dialog.style.width = '90%';
          dialog.style.maxWidth = '800px';
          dialog.style.padding = '20px';

          // html.jsのHTML構造を挿入
          dialog.innerHTML = `<section class="inner">
            <h1 class="title">Hand Draw</h1>
            <ul class="ui-set">
              <li>
                <label class="form-check-label">
                  <input class="form-type-select" type="radio" name="mode" value="1" checked>
                  <i class="fa-solid fa-pen"></i>
                  ペン
                </label>
              </li>
              <li>
                <label class="form-check-label">
                  <input class="form-type-select" type="radio" name="mode" value="2">
                  <i class="fa-solid fa-eraser"></i>
                  消しゴム
                </label>
              </li>
              <li>
                <i class="fa-solid fa-circle"></i>
                <input id="brush-size-range" type="range" class="form-weight-range" min="1" max="20" value="4"></input>
                <span id="brush-size" class="brush-size-num">4</span>
              </li>
              <li class="right">
                <a id="download" class="button-download" href="" download>
                  <i id="downloadMark" class="fa-solid fa-download"></i>
                  <span>ダウンロード</span>
                </a>
              </li>
            </ul>
            <article id="canvas-area" width="100%" class="canvas-wrapper">
              <canvas id="imageCanvas" class="image-canvas"></canvas>
              <canvas id="drawCanvas" class="draw-canvas"></canvas>
              <canvas id="tempCanvas" class="draw-temp-canvas"></canvas>
              <canvas id="pointerCanvas" class="ponter-canvas"></canvas>
              <dialog id="clear-modal" class="dialog-clear">
                <p>削除しても良いですか？</p>
                <form id="clear-modal-form" class="dialog-clear__buttons" method="dialog">
                  <button id="clearCancel" class="clear-no">キャンセル</button>
                  <button id="clearConfirm" class="clear-ok">削除</button>
                </form>
              </dialog>
            </article>
            <ul class="ui-set">
              <li>
                <button id="undo" class="button-undo">
                  <i id="undoMark" class="fa-solid fa-arrow-rotate-left"></i>
                  <span>戻す</span>
                </button>
              </li>
              <li>
                <button id="redo" class="button-redo">
                  <i id="redoMark" class="fa-solid fa-arrow-rotate-right"></i>
                  <span>進む</span>
                </button>
              </li>
              <li class="right">
                <button id="clear" class="button-clear">
                  <i id="clearMark" class="fa-solid fa-trash"></i>
                  <span>削除</span>
                </button>
              </li>
            </ul>
            <button id="close-dialog" style="margin-top: 20px; padding: 10px 20px;">閉じる</button>
          </section>`;

          // ダイアログをbodyに追加
          document.body.appendChild(dialog);

          // ダイアログを開く
          dialog.showModal();

          // handdraw.jsの機能を初期化
          setTimeout(() => {
            // ダイアログ内の要素を取得
            const imageCanvas = dialog.querySelector('#imageCanvas');
            const drawCanvas = dialog.querySelector('#drawCanvas');
            const tempCanvas = dialog.querySelector('#tempCanvas');
            const pointerCanvas = dialog.querySelector('#pointerCanvas');

            if (imageCanvas && drawCanvas && tempCanvas && pointerCanvas) {
              // handdraw.jsの初期化ロジックを実行（サムネイルキャンバスを渡す）
              initHandDrawInDialog(dialog, canvas);
            }
          }, 100);

          // ダイアログの内容をサムネイルにコピーする関数
          const copyDialogToThumb = () => {
            const imageCanvas = dialog.querySelector('#imageCanvas');
            const drawCanvas = dialog.querySelector('#drawCanvas');

            if (imageCanvas && drawCanvas && canvas) {
              // 描画内容のみを元の解像度で保存（画質劣化を防ぐため）
              const drawCanvasData = drawCanvas.toDataURL('image/png');
              canvas.setAttribute('data-draw-data', drawCanvasData);
              canvas.setAttribute('data-draw-width', drawCanvas.width.toString());
              canvas.setAttribute('data-draw-height', drawCanvas.height.toString());

              // サムネイル表示用に背景画像と描画内容をマージ
              const mergedCanvas = document.createElement('canvas');
              mergedCanvas.width = drawCanvas.width;
              mergedCanvas.height = drawCanvas.height;
              const mergedCtx = mergedCanvas.getContext('2d');

              // マージキャンバスにも高品質設定を適用
              mergedCtx.imageSmoothingEnabled = true;
              mergedCtx.imageSmoothingQuality = 'high';

              // 背景画像と描画内容をマージ
              mergedCtx.drawImage(imageCanvas, 0, 0);
              mergedCtx.drawImage(drawCanvas, 0, 0);

              // サムネイルキャンバスのコンテキストを取得
              const thumbCtx = canvas.getContext('2d');

              // 高品質なリサイズのための設定
              thumbCtx.imageSmoothingEnabled = true;
              thumbCtx.imageSmoothingQuality = 'high';

              // 現在のサムネイルの表示サイズを取得（data属性から、または既存のスタイルから）
              const savedWidth = canvas.getAttribute('data-display-width');
              const savedHeight = canvas.getAttribute('data-display-height');
              const currentWidth = savedWidth ? parseInt(savedWidth) : (canvas.clientWidth || parseInt(canvas.style.width) || 100);
              const currentHeight = savedHeight ? parseInt(savedHeight) : (canvas.clientHeight || parseInt(canvas.style.height) || Math.floor(currentWidth * (4 / 6)));

              // デバイスのピクセル比を考慮して高解像度化（内部解像度のみ変更、表示サイズは維持）
              const dpr = window.devicePixelRatio || 1;
              // より高品質な描画のため、品質倍率を適用（最大4倍まで）
              const qualityMultiplier = Math.min(dpr * 2, 4);
              const internalWidth = currentWidth * qualityMultiplier;
              const internalHeight = currentHeight * qualityMultiplier;

              // 内部解像度を設定（表示サイズは変更しない）
              canvas.width = internalWidth;
              canvas.height = internalHeight;
              // 表示サイズは既存のスタイルを維持（変更しない）
              canvas.style.width = currentWidth + 'px';
              canvas.style.height = currentHeight + 'px';

              // 表示サイズをdata属性に保存（次回のために）
              canvas.setAttribute('data-display-width', currentWidth.toString());
              canvas.setAttribute('data-display-height', currentHeight.toString());

              // スケーリングを適用
              thumbCtx.scale(qualityMultiplier, qualityMultiplier);

              // サムネイルにリサイズして描画（表示用）- 高品質なスムージングで描画
              // 段階的リサイズでより高品質に（大きなサイズ差がある場合）
              thumbCtx.clearRect(0, 0, currentWidth, currentHeight);

              // 中間解像度のキャンバスを使って段階的にリサイズ（品質向上）
              const sourceWidth = mergedCanvas.width;
              const sourceHeight = mergedCanvas.height;
              const targetWidth = currentWidth;
              const targetHeight = currentHeight;

              // サイズ差が大きい場合は段階的にリサイズ
              if (sourceWidth > targetWidth * 2 || sourceHeight > targetHeight * 2) {
                // 中間サイズのキャンバスを作成
                const intermediateCanvas = document.createElement('canvas');
                const intermediateWidth = Math.max(targetWidth * 2, sourceWidth / 2);
                const intermediateHeight = Math.max(targetHeight * 2, sourceHeight / 2);
                intermediateCanvas.width = intermediateWidth;
                intermediateCanvas.height = intermediateHeight;
                const intermediateCtx = intermediateCanvas.getContext('2d');
                intermediateCtx.imageSmoothingEnabled = true;
                intermediateCtx.imageSmoothingQuality = 'high';

                // 中間サイズにリサイズ
                intermediateCtx.drawImage(mergedCanvas, 0, 0, sourceWidth, sourceHeight, 0, 0, intermediateWidth, intermediateHeight);

                // 最終サイズにリサイズ
                thumbCtx.drawImage(intermediateCanvas, 0, 0, intermediateWidth, intermediateHeight, 0, 0, targetWidth, targetHeight);
              } else {
                // 直接リサイズ
                thumbCtx.drawImage(mergedCanvas, 0, 0, sourceWidth, sourceHeight, 0, 0, targetWidth, targetHeight);
              }
            }
          };

          // 閉じるボタンのイベント
          const closeButton = dialog.querySelector('#close-dialog');
          closeButton.addEventListener('click', () => {
            copyDialogToThumb();
            dialog.close();
            document.body.removeChild(dialog);
          });

          // ダイアログ外クリックで閉じる
          dialog.addEventListener('click', (e) => {
            if (e.target === dialog) {
              copyDialogToThumb();
              dialog.close();
              document.body.removeChild(dialog);
            }
          });
        });

        // セル内に要素追加
        newCell.appendChild( canvas );
        newCell.appendChild( button );
        // 非表示にしたセルの後に新しいセルを挿入
        cell.parentNode.insertBefore( newCell, cell.nextSibling );
      }
    }

  // DOM読み込み完了後に実行
  document.addEventListener('DOMContentLoaded', function() {
    // 初期化: テーブル内の drawing 用チェックボックスを含むセルを探す
    const canvasCheckboxes = document.querySelectorAll('input[type="radio"][value="drawing"]');
    canvasCheckboxes.forEach(function(checkbox) {
      processDrawingCheckbox(checkbox);
    });

    // テーブル内の変更を監視するMutationObserver
    const tables = document.querySelectorAll('table.subtable-gaia');
    tables.forEach(function(table) {
      const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
          // 新しいノードが追加された場合
          if (mutation.addedNodes.length > 0) {
            mutation.addedNodes.forEach(function(node) {
              // 追加されたノードが要素ノードの場合
              if (node.nodeType === 1) {
                // そのノード内のdrawing用チェックボックスを探す
                const checkboxes = node.querySelectorAll ? node.querySelectorAll('input[type="radio"][value="drawing"]:not([data-processed])') : [];
                checkboxes.forEach(function(checkbox) {
                  processDrawingCheckbox(checkbox);
                });

                // 追加されたノード自体がチェックボックスの場合
                if (node.tagName === 'INPUT' && node.type === 'radio' && node.value === 'drawing' && !node.hasAttribute('data-processed')) {
                  processDrawingCheckbox(node);
                }
              }
            });
          }
        });
      });

      // テーブルの子要素の変更を監視
      observer.observe(table, {
        childList: true,
        subtree: true
      });
    });

    // add-row-image-gaiaボタンのクリックイベントも監視（フォールバック）
    document.addEventListener('click', function(e) {
      // クリックされた要素がadd-row-image-gaiaボタンかチェック
      if (e.target && e.target.classList.contains('add-row-image-gaia')) {
        // 新しい行が追加された後に処理を実行（少し遅延を入れる）
        setTimeout(function() {
          // 新しく追加された行内のdrawing用チェックボックスを探す
          const newCanvasCheckboxes = document.querySelectorAll('input[type="radio"][value="drawing"]:not([data-processed])');
          newCanvasCheckboxes.forEach(function(checkbox) {
            processDrawingCheckbox(checkbox);
          });
        }, 100);
      }
    });
  });
})();
