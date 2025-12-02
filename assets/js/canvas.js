/*
 * Canvas 確保
 */

// handdraw.jsの機能をダイアログ内で初期化する関数
function initHandDrawInDialog(dialog, thumbCanvas, fieldCode) {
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

      // sessionStorageから保存されたデータを読み込む
      const storageKey = `canvas_temp_${fieldCode}`;
      const savedData = sessionStorage.getItem(storageKey);

      if (savedData) {
        // 一時保存されたデータを使用して読み込む
        const drawImg = new Image();
        drawImg.onload = () => {
          zoom(); // まずサイズを確定
          // 描画内容をそのまま描画
          ctxs.drawCtx.drawImage(drawImg, 0, 0, drawImg.width, drawImg.height, 0, 0, drawCanvas.width, drawCanvas.height);
          buttonStatusToggle();
        };
        drawImg.src = savedData;
      } else if (thumbCanvas && thumbCanvas.width > 0 && thumbCanvas.height > 0) {
        // サムネイルから読み込む
        const thumbCtx = thumbCanvas.getContext('2d');
        const thumbImageData = thumbCtx.getImageData(0, 0, thumbCanvas.width, thumbCanvas.height);

        // サムネイルに描画内容があるかチェック
        const hasThumbContent = thumbImageData.data.some((value, index) => {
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

  // フィールドコード"drawing"の文字列1行フィールドを処理する関数
  function processDrawingTextField(textField, showButton = true) {
    // 既に処理済みの場合はスキップ
    if (textField.hasAttribute('data-processed')) {
      return;
    }

    // input要素を探す
    const input = textField.querySelector('input.input-text-cybozu');
    if (!input) {
      return;
    }

    // 処理済みマークを付ける
    textField.setAttribute('data-processed', 'true');

    // input要素を非表示にする
    input.style.display = 'none';

    // フィールドコードを取得
    const classList = Array.from(textField.classList);
    const fieldClass = classList.find(cls => cls.startsWith('field-'));
    if (!fieldClass) {
      return;
    }
    const fieldCode = fieldClass.replace('field-', '');

    // canvasタグを作成
    const canvas = document.createElement('canvas');
    canvas.className = 'handDrawThumb';
    canvas.style.width = '100%';
    canvas.style.aspectRatio = '6/4';
    canvas.style.backgroundColor = 'lightgray';
    canvas.setAttribute('data-field-code', fieldCode);

    // 初期サイズを設定（高解像度対応）
    const initialWidth = 200;
    const initialHeight = Math.floor(initialWidth * (4 / 6));
    const dpr = window.devicePixelRatio || 1;
    const qualityMultiplier = Math.min(dpr * 2, 4);
    canvas.width = initialWidth * qualityMultiplier;
    canvas.height = initialHeight * qualityMultiplier;
    canvas.style.width = initialWidth + 'px';
    canvas.style.height = initialHeight + 'px';

    // 表示サイズをdata属性に保存
    canvas.setAttribute('data-display-width', initialWidth.toString());
    canvas.setAttribute('data-display-height', initialHeight.toString());

    // 高品質な描画設定
    const thumbCtx = canvas.getContext('2d');
    thumbCtx.imageSmoothingEnabled = true;
    thumbCtx.imageSmoothingQuality = 'high';
    thumbCtx.scale(qualityMultiplier, qualityMultiplier);

    //ボタンタグ生成（showButtonがfalseの場合は非表示）
    const button = document.createElement('button');
    button.className = 'popupButton';
    button.innerHTML = '編集する';
    button.style.display = showButton ? 'block' : 'none';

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
          // handdraw.jsの初期化ロジックを実行（サムネイルキャンバスとフィールドコードを渡す）
          initHandDrawInDialog(dialog, canvas, fieldCode);
        }
      }, 100);

      // ダイアログの内容をサムネイルにコピーする関数
      const copyDialogToThumb = () => {
        const imageCanvas = dialog.querySelector('#imageCanvas');
        const drawCanvas = dialog.querySelector('#drawCanvas');

        if (imageCanvas && drawCanvas && canvas) {
          // 描画内容のみを元の解像度で保存（画質劣化を防ぐため）
          const drawCanvasData = drawCanvas.toDataURL('image/png');

          // sessionStorageに保存
          const storageKey = `canvas_temp_${fieldCode}`;
          sessionStorage.setItem(storageKey, drawCanvasData);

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

          // 現在のサムネイルの表示サイズを取得
          const savedWidth = canvas.getAttribute('data-display-width');
          const savedHeight = canvas.getAttribute('data-display-height');
          const currentWidth = savedWidth ? parseInt(savedWidth) : (canvas.clientWidth || parseInt(canvas.style.width) || 100);
          const currentHeight = savedHeight ? parseInt(savedHeight) : (canvas.clientHeight || parseInt(canvas.style.height) || Math.floor(currentWidth * (4 / 6)));

          // デバイスのピクセル比を考慮して高解像度化
          const dpr = window.devicePixelRatio || 1;
          const qualityMultiplier = Math.min(dpr * 2, 4);
          const internalWidth = currentWidth * qualityMultiplier;
          const internalHeight = currentHeight * qualityMultiplier;

          // 内部解像度を設定（表示サイズは変更しない）
          canvas.width = internalWidth;
          canvas.height = internalHeight;
          canvas.style.width = currentWidth + 'px';
          canvas.style.height = currentHeight + 'px';

          // 表示サイズをdata属性に保存
          canvas.setAttribute('data-display-width', currentWidth.toString());
          canvas.setAttribute('data-display-height', currentHeight.toString());

          // スケーリングを適用
          thumbCtx.scale(qualityMultiplier, qualityMultiplier);

          // サムネイルにリサイズして描画（表示用）
          thumbCtx.clearRect(0, 0, currentWidth, currentHeight);

          // 中間解像度のキャンバスを使って段階的にリサイズ
          const sourceWidth = mergedCanvas.width;
          const sourceHeight = mergedCanvas.height;
          const targetWidth = currentWidth;
          const targetHeight = currentHeight;

          // サイズ差が大きい場合は段階的にリサイズ
          if (sourceWidth > targetWidth * 2 || sourceHeight > targetHeight * 2) {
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

    // 要素を追加
    const controlValue = textField.querySelector('.control-value-gaia');
    if (controlValue) {
      controlValue.appendChild(canvas);
      controlValue.appendChild(button);
    }

    // input要素からデータを読み込んでサムネイルに表示
    if (input.value) {
      loadCanvasFromBase64(canvas, input.value);
    }
  }

  // base64データからcanvasに描画する関数
  function loadCanvasFromBase64(canvas, base64Data) {
    if (!base64Data) return;

    const thumbCtx = canvas.getContext('2d');
    const drawImg = new Image();

    drawImg.onload = function() {
      // 高品質な描画設定
      thumbCtx.imageSmoothingEnabled = true;
      thumbCtx.imageSmoothingQuality = 'high';

      // 背景画像を読み込む
      const bgImg = new Image();
      bgImg.src = '/assets/img/sample.png';
      bgImg.onload = function() {
        // 背景画像を描画
        const displayWidth = parseInt(canvas.getAttribute('data-display-width')) || 200;
        const displayHeight = parseInt(canvas.getAttribute('data-display-height')) || Math.floor(displayWidth * (4 / 6));
        const dpr = window.devicePixelRatio || 1;
        const qualityMultiplier = Math.min(dpr * 2, 4);

        // 内部解像度を設定
        const internalWidth = displayWidth * qualityMultiplier;
        const internalHeight = displayHeight * qualityMultiplier;
        canvas.width = internalWidth;
        canvas.height = internalHeight;
        canvas.style.width = displayWidth + 'px';
        canvas.style.height = displayHeight + 'px';

        // スケーリングを適用
        thumbCtx.scale(qualityMultiplier, qualityMultiplier);

        // 背景画像を描画
        thumbCtx.drawImage(bgImg, 0, 0, displayWidth, displayHeight);

        // 描画内容を上に重ねる
        thumbCtx.drawImage(drawImg, 0, 0, displayWidth, displayHeight);
      };
    };

    drawImg.onerror = function() {
      console.error('Failed to load canvas image data');
    };

    drawImg.src = base64Data;
  }

  // レコード確認画面（詳細表示画面）かどうかを判定する関数
  function isDetailView() {
    // URLから判定
    if (typeof location !== 'undefined' && location.href) {
      if (location.href.includes('/k/') && location.href.includes('/show#')) {
        return true;
      }
    }
    return false;
  }

  // DOM読み込み完了後に実行
  document.addEventListener('DOMContentLoaded', function() {
    // レコード確認画面かどうかを判定
    const isDetail = isDetailView();

    // フィールドコード"drawing"の文字列1行フィールドを探す
    const drawingFields = document.querySelectorAll('.control-single_line_text-field-gaia.field-drawing');
    drawingFields.forEach(function(field) {
      // レコード確認画面では編集ボタンを非表示
      processDrawingTextField(field, !isDetail);
    });

    // テーブル内の変更を監視するMutationObserver
    const tables = document.querySelectorAll('table.subtable-gaia');
    tables.forEach(function(table) {
      const observer = new MutationObserver(function(mutations) {
        const isDetail = isDetailView();

        mutations.forEach(function(mutation) {
          if (mutation.addedNodes.length > 0) {
            mutation.addedNodes.forEach(function(node) {
              if (node.nodeType === 1) {
                // そのノード内のdrawing用フィールドを探す
                const fields = node.querySelectorAll ? node.querySelectorAll('.control-single_line_text-field-gaia.field-drawing:not([data-processed])') : [];
                fields.forEach(function(field) {
                  processDrawingTextField(field, !isDetail);
                });
              }
            });
          }
        });
      });

      observer.observe(table, {
        childList: true,
        subtree: true
      });
    });

    // add-row-image-gaiaボタンのクリックイベントも監視
    document.addEventListener('click', function(e) {
      if (e.target && e.target.classList.contains('add-row-image-gaia')) {
        setTimeout(function() {
          const isDetail = isDetailView();
          const newFields = document.querySelectorAll('.control-single_line_text-field-gaia.field-drawing:not([data-processed])');
          newFields.forEach(function(field) {
            processDrawingTextField(field, !isDetail);
          });
        }, 100);
      }
    });
  });

  // kintoneのイベント処理
  if (typeof kintone !== 'undefined') {
    // レコード作成時の保存イベント
    kintone.events.on('app.record.create.submit', function(event) {
      return saveCanvasDataToRecord(event);
    });

    // レコード編集時の保存イベント
    kintone.events.on('app.record.edit.submit', function(event) {
      return saveCanvasDataToRecord(event);
    });

    // レコード表示画面の表示イベント
    kintone.events.on('app.record.detail.show', function(event) {
      setTimeout(function() {
        const drawingFields = document.querySelectorAll('.control-single_line_text-field-gaia.field-drawing:not([data-processed])');
        drawingFields.forEach(function(field) {
          processDrawingTextField(field, false);
        });
      }, 100);
      return event;
    });

    // レコード編集画面の表示イベント
    kintone.events.on('app.record.edit.show', function(event) {
      setTimeout(function() {
        const drawingFields = document.querySelectorAll('.control-single_line_text-field-gaia.field-drawing:not([data-processed])');
        drawingFields.forEach(function(field) {
          processDrawingTextField(field, true);
        });
      }, 100);
      return event;
    });

    // キャンセルボタンが押された場合
    kintone.events.on(['app.record.create.cancel', 'app.record.edit.cancel'], function(event) {
      // sessionStorageから一時保存データを削除
      clearAllTempCanvasData();
      return event;
    });
  }

  // sessionStorageに一時保存されたcanvasデータをinput要素に転写する関数
  function saveCanvasDataToRecord(event) {
    try {
      // すべてのdrawingフィールドを探す
      const drawingFields = document.querySelectorAll('.control-single_line_text-field-gaia.field-drawing');

      drawingFields.forEach(function(field) {
        const input = field.querySelector('input.input-text-cybozu');
        if (!input) return;

        // フィールドコードを取得
        const classList = Array.from(field.classList);
        const fieldClass = classList.find(cls => cls.startsWith('field-'));
        if (!fieldClass) return;
        const fieldCode = fieldClass.replace('field-', '');

        // sessionStorageから一時保存データを取得
        const storageKey = `canvas_temp_${fieldCode}`;
        const savedData = sessionStorage.getItem(storageKey);

        if (savedData) {
          // input要素に転写
          input.value = savedData;

          // kintoneのレコードにも反映
          if (event.record[fieldCode]) {
            event.record[fieldCode].value = savedData;
          }
        }
      });
    } catch (error) {
      console.error('Error saving canvas data:', error);
    }

    return event;
  }

  // すべての一時保存データを削除する関数
  function clearAllTempCanvasData() {
    // sessionStorageから"canvas_temp_"で始まるキーを削除
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith('canvas_temp_')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => sessionStorage.removeItem(key));
  }
})();
