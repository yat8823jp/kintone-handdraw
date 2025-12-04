/*
 * Canvas 確保
 */

// handdraw.jsの機能をダイアログ内で初期化する関数
function initHandDrawInDialog(dialog, thumbCanvas, fieldCode, inputElement) {
  const imageCanvas = dialog.querySelector('#imageCanvas');
  const drawCanvas = dialog.querySelector('#drawCanvas');
  const tempCanvas = dialog.querySelector('#tempCanvas');
  const pointerCanvas = dialog.querySelector('#pointerCanvas');
  // 背景画像のパス（kintone環境に合わせて調整）
  const BGIMG = 'https://example.com/assets/img/sample.png'; // 実際のURLに変更してください
  // または背景画像を使わない場合は、白背景にする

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
    // 背景画像を読み込む処理
    const loadBackgroundAndData = () => {
      // データの読み込み優先順位:
      // 1. input要素の描画内容（編集時・kintoneに保存されているデータ）
      // 2. サムネイルcanvas（フォールバック）
      // 注: inputには描画内容のみ（透明背景PNG）が保存されている

      // input要素からbase64データを取得
      let inputData = null;
      if (inputElement) {
        if (inputElement.tagName === 'INPUT') {
          inputData = inputElement.value;
          console.log('DIALOG - Input element has data:', inputData ? 'yes (' + inputData.length + ' chars)' : 'no');
        } else if (inputElement.tagName === 'SPAN') {
          inputData = inputElement.textContent.trim();
          console.log('DIALOG - Span element has data:', inputData ? 'yes (' + inputData.length + ' chars)' : 'no');
        }
      }

      // まずzoom()を呼び出してcanvasのサイズを確定
      zoom();
      console.log('DIALOG - zoom() called, drawCanvas size:', drawCanvas.width, 'x', drawCanvas.height);

      if (inputData && inputData.startsWith('data:image')) {
        // input要素にデータがある場合（編集時・kintoneに保存されているデータ）
        console.log('DIALOG - Loading from input/span element');
        console.log('DIALOG - Input data preview:', inputData.substring(0, 50) + '...');

        const drawImg = new Image();
        drawImg.onload = () => {
          console.log('DIALOG - Draw image loaded successfully!');
          console.log('DIALOG - Image size:', drawImg.width, 'x', drawImg.height);
          console.log('DIALOG - drawCanvas size:', drawCanvas.width, 'x', drawCanvas.height);

          try {
            // 描画内容をそのまま描画（透明背景なので背景は二重にならない）
            ctxs.drawCtx.drawImage(drawImg, 0, 0, drawImg.width, drawImg.height, 0, 0, drawCanvas.width, drawCanvas.height);
            console.log('DIALOG - Draw image drawn to canvas successfully!');
            buttonStatusToggle();
          } catch (error) {
            console.error('DIALOG - Error drawing to canvas:', error);
          }
        };

        drawImg.onerror = () => {
          console.error('DIALOG - Failed to load draw image');
          console.error('DIALOG - Base64 preview:', inputData.substring(0, 100));
        };

        console.log('DIALOG - Setting drawImg.src...');
        drawImg.src = inputData;
      } else {
        console.log('DIALOG - No input data or invalid format');
        if (inputData) {
          console.log('DIALOG - Data prefix:', inputData.substring(0, 50));
        }

        // サムネイルから読み込む
        if (thumbCanvas && thumbCanvas.width > 0 && thumbCanvas.height > 0) {
          console.log('DIALOG - Loading from thumbnail canvas');
          const thumbCtx = thumbCanvas.getContext('2d');
          const thumbImageData = thumbCtx.getImageData(0, 0, thumbCanvas.width, thumbCanvas.height);

          // サムネイルに描画内容があるかチェック
          const hasThumbContent = thumbImageData.data.some((value, index) => {
            return index % 4 === 3 && value > 0;
          });

          if (hasThumbContent) {
            console.log('DIALOG - Thumbnail has content, drawing to canvas');
            // サムネイルの内容をダイアログのサイズに拡大して描画
            ctxs.drawCtx.drawImage(thumbCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height, 0, 0, drawCanvas.width, drawCanvas.height);
            console.log('DIALOG - Thumbnail drawn to canvas');
            buttonStatusToggle();
          } else {
            console.log('DIALOG - Thumbnail has no content');
          }
        } else {
          console.log('DIALOG - No thumbnail canvas available');
        }
      }
    };

    const img = new Image(canvas.width, canvas.height);
    img.src = BGIMG;

    img.addEventListener('load', () => {
      console.log('DIALOG - Background image loaded successfully');
      // 背景画像を描画
      ctxs.imageCtx.drawImage(img, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      // データを読み込む
      loadBackgroundAndData();
    });

    img.addEventListener('error', () => {
      console.warn('DIALOG - Background image failed to load, using white background');
      // 背景画像が読み込めない場合は白背景を描画
      ctxs.imageCtx.fillStyle = '#FFFFFF';
      ctxs.imageCtx.fillRect(0, 0, canvas.width, canvas.height);
      // データを読み込む
      loadBackgroundAndData();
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

  // thead内のヘッダーセルから「手書きメモ」を探して、対応するtdセルのinputまたはspanを処理する関数
  function processDrawingTextField(element, fieldCode, showButton = true) {
    console.log('processDrawingTextField: element =', element.tagName, ', fieldCode =', fieldCode, ', showButton =', showButton);

    // 既に処理済みの場合はスキップ
    if (element.hasAttribute('data-processed')) {
      console.log('Already processed, skipping');
      return;
    }

    // 処理済みマークを付ける
    element.setAttribute('data-processed', 'true');

    // 要素がinputの場合は非表示にする
    if (element.tagName === 'INPUT') {
      element.style.display = 'none';
      console.log('Hidden INPUT element');
    }
    // 要素がspanの場合も非表示にする
    else if (element.tagName === 'SPAN') {
      element.style.display = 'none';
      console.log('Hidden SPAN element');
    }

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
          // handdraw.jsの初期化ロジックを実行（サムネイルキャンバス、フィールドコード、input要素を渡す）
          initHandDrawInDialog(dialog, canvas, fieldCode, element);
        }
      }, 100);

      // ダイアログの内容をサムネイルにコピーする関数
      const copyDialogToThumb = () => {
        const imageCanvas = dialog.querySelector('#imageCanvas');
        const drawCanvas = dialog.querySelector('#drawCanvas');

        if (imageCanvas && drawCanvas && canvas) {
          console.log('=== copyDialogToThumb: Starting ===');
          console.log('drawCanvas size:', drawCanvas.width, 'x', drawCanvas.height);
          console.log('imageCanvas size:', imageCanvas.width, 'x', imageCanvas.height);

          // 描画内容があるかチェック
          const drawCtx = drawCanvas.getContext('2d');
          const drawImageData = drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);
          const drawDataArray = drawImageData.data;
          let hasDrawnContent = false;
          for (let i = 0; i < drawDataArray.length; i += 4) {
            if (drawDataArray[i + 3] > 0) { // アルファチャンネルをチェック
              hasDrawnContent = true;
              break;
            }
          }
          console.log('Has drawn content:', hasDrawnContent);

          // 背景画像と描画内容をマージしたキャンバスを作成
          const mergedCanvas = document.createElement('canvas');
          mergedCanvas.width = drawCanvas.width;
          mergedCanvas.height = drawCanvas.height;
          const mergedCtx = mergedCanvas.getContext('2d');
          console.log('mergedCanvas size:', mergedCanvas.width, 'x', mergedCanvas.height);

          // マージキャンバスにも高品質設定を適用
          mergedCtx.imageSmoothingEnabled = true;
          mergedCtx.imageSmoothingQuality = 'high';

          // 背景画像と描画内容をマージ
          mergedCtx.drawImage(imageCanvas, 0, 0);
          console.log('Merged background image');
          mergedCtx.drawImage(drawCanvas, 0, 0);
          console.log('Merged draw canvas');

          // マージされたキャンバスの内容を確認
          const mergedData = mergedCtx.getImageData(0, 0, mergedCanvas.width, mergedCanvas.height);
          const mergedArray = mergedData.data;
          let hasMergedContent = false;
          for (let i = 0; i < mergedArray.length; i += 4) {
            if (mergedArray[i + 3] > 0) {
              hasMergedContent = true;
              break;
            }
          }
          console.log('Merged canvas has content:', hasMergedContent);

          // 描画内容のみをbase64に変換（透明背景のPNG）
          const drawCanvasData = drawCanvas.toDataURL('image/png');
          console.log('drawCanvasData length:', drawCanvasData.length);
          console.log('drawCanvasData preview:', drawCanvasData.substring(0, 100));

          // マージされた画像もbase64に変換（サムネイル表示・kintone保存用）
          const mergedCanvasData = mergedCanvas.toDataURL('image/png');
          console.log('mergedCanvasData length:', mergedCanvasData.length);

          // sessionStorageにマージ済みを保存（サムネイル表示用）
          const storageKey = `canvas_temp_${fieldCode}`;
          sessionStorage.setItem(storageKey, mergedCanvasData);
          console.log('Saved to sessionStorage - merged:', storageKey);

          // input要素には描画内容のみを代入（kintone保存用）
          // 理由: 描画内容のみを保存すれば、表示時に背景画像を重ねることができる
          if (element && element.tagName === 'INPUT') {
            element.value = drawCanvasData; // 描画内容のみ（透明背景PNG）
            console.log('Updated input element with draw-only data');
          }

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
          console.log('Cleared thumbnail canvas');

          // 中間解像度のキャンバスを使って段階的にリサイズ
          const sourceWidth = mergedCanvas.width;
          const sourceHeight = mergedCanvas.height;
          const targetWidth = currentWidth;
          const targetHeight = currentHeight;
          console.log('Resize from', sourceWidth, 'x', sourceHeight, 'to', targetWidth, 'x', targetHeight);

          // サイズ差が大きい場合は段階的にリサイズ
          if (sourceWidth > targetWidth * 2 || sourceHeight > targetHeight * 2) {
            console.log('Using intermediate resize');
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
            console.log('Drew to intermediate canvas');

            // 最終サイズにリサイズ
            thumbCtx.drawImage(intermediateCanvas, 0, 0, intermediateWidth, intermediateHeight, 0, 0, targetWidth, targetHeight);
            console.log('Drew from intermediate to thumbnail');
          } else {
            console.log('Using direct resize');
            // 直接リサイズ
            thumbCtx.drawImage(mergedCanvas, 0, 0, sourceWidth, sourceHeight, 0, 0, targetWidth, targetHeight);
            console.log('Drew directly to thumbnail');
          }

          // input要素に描画内容のみを代入（kintone保存用、編集時にダイアログで読み込むため）
          if (element && element.tagName === 'INPUT') {
            element.value = drawCanvasData;
            console.log('Updated input element with draw-only base64 data');
          }

          console.log('=== copyDialogToThumb: Completed ===');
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

    // 要素の親要素に追加
    const parent = element.parentNode;
    if (parent) {
      parent.appendChild(canvas);
      parent.appendChild(button);
    }

    // サムネイルにデータを読み込む
    // input要素またはspan要素からbase64データを取得
    let dataValue = null;
    if (element.tagName === 'INPUT') {
      dataValue = element.value;
      console.log('Input element value:', dataValue ? 'YES (' + dataValue.length + ' chars)' : 'NO');
    } else if (element.tagName === 'SPAN') {
      // span要素からbase64データを取得
      dataValue = element.textContent.trim();
      console.log('Span element textContent:', dataValue ? 'YES (' + dataValue.length + ' chars)' : 'NO');
    }

    console.log('DataValue preview:', dataValue ? dataValue.substring(0, 80) + '...' : 'EMPTY');

    // base64データがあればcanvasに描画（背景画像なし）
    if (dataValue && dataValue.startsWith('data:image')) {
      console.log('Loading canvas from base64 data...');
      console.log('DataValue length:', dataValue.length);

      // base64データを画像として読み込み
      const img = new Image();
      img.onload = function() {
        console.log('Image loaded successfully, size:', img.width, 'x', img.height);

        // canvasに描画
        const ctx = canvas.getContext('2d');
        const displayWidth = parseInt(canvas.getAttribute('data-display-width')) || 200;
        const displayHeight = parseInt(canvas.getAttribute('data-display-height')) || Math.floor(displayWidth * (4 / 6));
        const dpr = window.devicePixelRatio || 1;
        const qualityMultiplier = Math.min(dpr * 2, 4);

        console.log('Canvas dimensions - display:', displayWidth, 'x', displayHeight, ', quality:', qualityMultiplier);

        canvas.width = displayWidth * qualityMultiplier;
        canvas.height = displayHeight * qualityMultiplier;
        canvas.style.width = displayWidth + 'px';
        canvas.style.height = displayHeight + 'px';

        console.log('Canvas internal dimensions:', canvas.width, 'x', canvas.height);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(qualityMultiplier, qualityMultiplier);
        ctx.clearRect(0, 0, displayWidth, displayHeight);

        console.log('Drawing image to canvas...');

        // base64データ（背景画像が既に含まれている）をそのまま描画
        ctx.drawImage(img, 0, 0, displayWidth, displayHeight);

        console.log('Canvas drawing completed successfully');
      };

      img.onerror = function() {
        console.error('Failed to load image from base64');
        console.error('Base64 data preview:', dataValue.substring(0, 100));
      };

      console.log('Setting img.src with base64 data...');
      img.src = dataValue;
    } else {
      console.log('No valid base64 data found');
      if (dataValue) {
        console.log('Data exists but does not start with "data:image"');
        console.log('Actual prefix:', dataValue.substring(0, 50));
      }
    }
  }

  // thead内のヘッダーセルから「手書きメモ」を探して、対応するセルのインデックスを取得する関数
  function findHandwritingMemoColumnIndex() {
    console.log('findHandwritingMemoColumnIndex: Starting');
    const tables = document.querySelectorAll('table.subtable-gaia');
    console.log('Found tables:', tables.length);
    const columnIndexes = [];

    tables.forEach(function(table, tableIndex) {
      const thead = table.querySelector('thead');
      if (!thead) {
        console.log('Table', tableIndex, 'has no thead');
        return;
      }

      const headerCells = thead.querySelectorAll('th');
      console.log('Table', tableIndex, '- header cells:', headerCells.length);

      headerCells.forEach(function(th, index) {
        const labelText = th.textContent.trim();
        console.log('Header cell', index, ':', labelText);

        if (labelText.includes('手書きメモ')) {
          console.log('Found "手書きメモ" at index', index);
          columnIndexes.push({
            table: table,
            index: index
          });
        }
      });
    });

    console.log('Total column indexes found:', columnIndexes.length);
    return columnIndexes;
  }

  // テーブルの行から、指定されたカラムインデックスのinput要素またはspan要素を取得する関数
  function getElementFromRow(row, columnIndex) {
    const cells = row.querySelectorAll('td');
    console.log('getElementFromRow: cells count =', cells.length, ', columnIndex =', columnIndex);

    if (columnIndex < cells.length) {
      const cell = cells[columnIndex];
      console.log('Cell HTML:', cell.innerHTML.substring(0, 100) + '...');

      // まずinput要素を探す（編集画面）
      let element = cell.querySelector('input.input-text-cybozu');
      console.log('Found input element:', !!element);

      // input要素がない場合、span要素を探す（詳細表示画面）
      if (!element) {
        element = cell.querySelector('span.control-value-content-gaia');
        console.log('Found span element:', !!element);
        if (element) {
          console.log('Span content:', element.textContent.substring(0, 100) + '...');
        }
      }

      return element;
    }
    return null;
  }

  // テーブルの行から、フィールドコードを取得する関数
  function getFieldCodeFromElement(element) {
    // 要素の親要素からフィールドコードを取得
    let parent = element.parentNode;
    while (parent) {
      const classList = Array.from(parent.classList);
      const fieldClass = classList.find(cls => cls.startsWith('field-'));
      if (fieldClass) {
        return fieldClass.replace('field-', '');
      }
      parent = parent.parentNode;
    }
    return null;
  }

  // すべての「手書きメモ」フィールドを処理する関数
  function processAllHandwritingMemoFields(showButton = true) {
    console.log('processAllHandwritingMemoFields: showButton =', showButton);
    const columnInfos = findHandwritingMemoColumnIndex();
    console.log('Found column infos:', columnInfos.length);

    columnInfos.forEach(function(columnInfo) {
      const table = columnInfo.table;
      const columnIndex = columnInfo.index;
      console.log('Processing table, column index:', columnIndex);

      // テーブルの各行を処理
      const rows = table.querySelectorAll('tbody tr');
      console.log('Found rows:', rows.length);

      rows.forEach(function(row, rowIndex) {
        const element = getElementFromRow(row, columnIndex);
        console.log('Row', rowIndex, '- element:', element ? element.tagName : 'null', ', processed:', element ? element.hasAttribute('data-processed') : 'N/A');

        if (element && !element.hasAttribute('data-processed')) {
          const fieldCode = getFieldCodeFromElement(element);
          console.log('Row', rowIndex, '- fieldCode:', fieldCode);

          if (fieldCode) {
            processDrawingTextField(element, fieldCode, showButton);
          }
        }
      });
    });
  }

  // base64データからcanvasに描画する関数（サムネイル表示用）
  // isMerged: trueの場合、base64データは既にマージ済み（背景+描画）
  //           falseの場合、描画のみなので背景画像と合成する
  function loadCanvasFromBase64(canvas, base64Data, isMerged = false) {
    if (!base64Data) {
      console.warn('loadCanvasFromBase64: No base64 data provided');
      return;
    }

    console.log('loadCanvasFromBase64: Starting to load image from base64');
    console.log('Base64 data length:', base64Data.length);
    console.log('Base64 data preview:', base64Data.substring(0, 100) + '...');
    console.log('Is merged data:', isMerged);

    const img = new Image();

    img.onload = function() {
      console.log('loadCanvasFromBase64: Image loaded successfully');
      console.log('Image dimensions:', img.width, 'x', img.height);

      if (isMerged) {
        // マージ済みデータの場合、そのまま表示
        drawToCanvas(img, null);
      } else {
        // 描画のみの場合、背景画像と合成
        const bgImg = new Image();
        bgImg.src = '/assets/img/sample.png';

        bgImg.onload = function() {
          console.log('loadCanvasFromBase64: Background image loaded successfully');
          drawToCanvas(bgImg, img);
        };

        bgImg.onerror = function() {
          console.error('loadCanvasFromBase64: Failed to load background image');
        };
      }
    };

    const drawToCanvas = function(bgImg, drawImg) {
      try {
        // 表示サイズを取得
        const displayWidth = parseInt(canvas.getAttribute('data-display-width')) || 200;
        const displayHeight = parseInt(canvas.getAttribute('data-display-height')) || Math.floor(displayWidth * (4 / 6));
        const dpr = window.devicePixelRatio || 1;
        const qualityMultiplier = Math.min(dpr * 2, 4);

        console.log('Canvas target dimensions:', displayWidth, 'x', displayHeight, 'quality:', qualityMultiplier);

        // 内部解像度を設定
        const internalWidth = displayWidth * qualityMultiplier;
        const internalHeight = displayHeight * qualityMultiplier;
        canvas.width = internalWidth;
        canvas.height = internalHeight;
        canvas.style.width = displayWidth + 'px';
        canvas.style.height = displayHeight + 'px';

        console.log('Canvas internal dimensions:', internalWidth, 'x', internalHeight);

        // コンテキストを取得（canvasサイズ変更後は必ず再取得）
        const ctx = canvas.getContext('2d');

        // コンテキストをクリア
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 高品質な描画設定
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // 変換をリセット
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        // スケーリングを適用
        ctx.scale(qualityMultiplier, qualityMultiplier);

        if (drawImg) {
          // 背景画像と描画内容を両方描画
          ctx.drawImage(bgImg, 0, 0, displayWidth, displayHeight);
          console.log('loadCanvasFromBase64: Background image drawn');
          ctx.drawImage(drawImg, 0, 0, displayWidth, displayHeight);
          console.log('loadCanvasFromBase64: Draw image drawn');
        } else {
          // マージ済み画像をそのまま描画
          ctx.drawImage(bgImg, 0, 0, displayWidth, displayHeight);
          console.log('loadCanvasFromBase64: Merged image drawn');
        }

        console.log('loadCanvasFromBase64: Canvas drawing completed successfully');
      } catch (error) {
        console.error('loadCanvasFromBase64: Error during drawing:', error);
      }
    };

    img.onerror = function() {
      console.error('loadCanvasFromBase64: Failed to load image data');
      console.error('Base64 data may be invalid or corrupted');
      console.error('Base64 prefix:', base64Data.substring(0, 50));
    };

    // 画像の読み込みを開始
    img.src = base64Data;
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

    // thead内のヘッダーセルから「手書きメモ」を探して処理
    processAllHandwritingMemoFields(!isDetail);

    // テーブル内の変更を監視するMutationObserver
    const tables = document.querySelectorAll('table.subtable-gaia');
    tables.forEach(function(table) {
      const observer = new MutationObserver(function(mutations) {
        const isDetail = isDetailView();

        mutations.forEach(function(mutation) {
          if (mutation.addedNodes.length > 0) {
            mutation.addedNodes.forEach(function(node) {
              if (node.nodeType === 1) {
                // 新しく追加されたノードを処理
                processAllHandwritingMemoFields(!isDetail);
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
          processAllHandwritingMemoFields(!isDetail);
        }, 100);
      }
    });
  });

  // kintoneのイベント処理
  if (typeof kintone !== 'undefined') {
    // レコード作成時の保存イベント
    kintone.events.on('app.record.create.submit', function(event) {
      const result = saveCanvasDataToRecord(event);
      // 保存成功後、sessionStorageをクリア
      return result;
    });

    // レコード作成成功後のイベント
    kintone.events.on('app.record.create.submit.success', function(event) {
      // 保存成功後、sessionStorageとdata-processed属性をクリア
      clearAllTempCanvasData();
      clearProcessedAttributes();
      console.log('Cleared sessionStorage and processed attributes after successful save');
      return event;
    });

    // レコード編集時の保存イベント
    kintone.events.on('app.record.edit.submit', function(event) {
      const result = saveCanvasDataToRecord(event);
      return result;
    });

    // レコード編集成功後のイベント
    kintone.events.on('app.record.edit.submit.success', function(event) {
      // 保存成功後、sessionStorageとdata-processed属性をクリア
      clearAllTempCanvasData();
      clearProcessedAttributes();
      console.log('Cleared sessionStorage and processed attributes after successful save');
      return event;
    });

    // レコード表示画面の表示イベント
    kintone.events.on('app.record.detail.show', function(event) {
      console.log('=== app.record.detail.show: Starting ===');
      setTimeout(function() {
        console.log('Processing handwriting memo fields in detail view...');
        processAllHandwritingMemoFields(false);
      }, 100);
      return event;
    });

    // レコード編集画面の表示イベント
    kintone.events.on('app.record.edit.show', function(event) {
      console.log('=== app.record.edit.show: Starting ===');
      setTimeout(function() {
        console.log('Processing handwriting memo fields in edit view...');
        processAllHandwritingMemoFields(true);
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

  // サブテーブルのフィールドコードを取得する関数
  function getSubtableFieldCode() {
    const subtableRow = document.querySelector('.subtable-row-gaia');
    if (subtableRow) {
      const classList = Array.from(subtableRow.classList);
      const subtableClass = classList.find(cls => cls.startsWith('subtable-row-'));
      if (subtableClass) {
        return subtableClass.replace('subtable-row-', '');
      }
    }

    const table = document.querySelector('table.subtable-gaia');
    if (table) {
      const classList = Array.from(table.classList);
      const subtableClass = classList.find(cls => cls.startsWith('subtable-') && cls !== 'subtable-gaia');
      if (subtableClass) {
        return subtableClass.replace('subtable-', '');
      }
    }

    return null;
  }

  // canvasデータをkintoneレコードに保存する関数
  // input要素には既に描画のみが入っているので、そのまま保存される
  function saveCanvasDataToRecord(event) {
    try {
      console.log('=== saveCanvasDataToRecord: Starting ===');

      // サブテーブルのフィールドコードを取得
      const subtableFieldCode = getSubtableFieldCode();
      console.log('Subtable field code:', subtableFieldCode);

      if (!subtableFieldCode) {
        console.warn('Subtable field code not found');
        return event;
      }

      // サブテーブルのデータを取得
      let subtableData = event.record[subtableFieldCode];
      if (!subtableData && typeof subtableFieldCode === 'string') {
        subtableData = event.record[parseInt(subtableFieldCode)];
      }

      if (!subtableData || !subtableData.value) {
        console.warn('Subtable data not found');
        return event;
      }

      const subtableRows = subtableData.value;
      console.log('Subtable rows count:', subtableRows.length);

      // thead内のヘッダーセルから「手書きメモ」を探す
      const columnInfos = findHandwritingMemoColumnIndex();

      columnInfos.forEach(function(columnInfo) {
        const table = columnInfo.table;
        const columnIndex = columnInfo.index;

        // テーブルの各行を処理
        const rows = table.querySelectorAll('tbody tr');
        rows.forEach(function(row, rowIndex) {
          if (rowIndex >= subtableRows.length) {
            console.log('Row index', rowIndex, 'exceeds subtable rows, skipping');
            return;
          }

          const element = getElementFromRow(row, columnIndex);
          if (!element) return;

          // input要素のみ処理（span要素は詳細表示画面なので処理しない）
          if (element.tagName !== 'INPUT') return;

          // フィールドコードを取得
          const fieldCode = getFieldCodeFromElement(element);
          if (!fieldCode) return;

          console.log('Row', rowIndex, '- Processing field:', fieldCode);
          console.log('Input value length:', element.value ? element.value.length : 0);

          // input要素に既にデータが入っている場合、サブテーブルのレコードに反映
          if (element.value) {
            const rowData = subtableRows[rowIndex].value;
            if (rowData[fieldCode] !== undefined) {
              if (!rowData[fieldCode]) {
                rowData[fieldCode] = { type: 'SINGLE_LINE_TEXT', value: '' };
              }
              rowData[fieldCode].value = element.value;
              console.log('Saved to subtable row', rowIndex, 'field', fieldCode);
            } else {
              // 数値のフィールドコードの場合も試行
              const numericFieldCode = parseInt(fieldCode);
              if (!isNaN(numericFieldCode) && rowData[numericFieldCode] !== undefined) {
                if (!rowData[numericFieldCode]) {
                  rowData[numericFieldCode] = { type: 'SINGLE_LINE_TEXT', value: '' };
                }
                rowData[numericFieldCode].value = element.value;
                console.log('Saved to subtable row', rowIndex, 'field', numericFieldCode);
              } else {
                console.warn('Field not found in subtable row:', fieldCode);
                console.log('Available fields:', Object.keys(rowData));
              }
            }
          } else {
            console.log('Input value is empty, skipping save');
          }
        });
      });

      console.log('=== saveCanvasDataToRecord: Completed ===');
    } catch (error) {
      console.error('Error saving canvas data:', error);
    }

    return event;
  }

  // すべての一時保存データを削除する関数
  function clearAllTempCanvasData() {
    // sessionStorageから"canvas_temp_"と"canvas_draw_"で始まるキーを削除
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && (key.startsWith('canvas_temp_') || key.startsWith('canvas_draw_'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => {
      console.log('Removing sessionStorage key:', key);
      sessionStorage.removeItem(key);
    });
  }

  // data-processed属性をすべてクリアする関数
  function clearProcessedAttributes() {
    // すべてのinput要素とspan要素からdata-processed属性を削除
    const processedElements = document.querySelectorAll('[data-processed]');
    processedElements.forEach(function(el) {
      el.removeAttribute('data-processed');
      console.log('Removed data-processed from', el.tagName);
    });
  }
})();
