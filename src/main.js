import './style.css';
import { StageScene } from './stage.js';

const EJS_VERSION = '4.2.3';
const DATA_PATH = `${import.meta.env.BASE_URL}vendor/emulatorjs/data/`;
const EJS_SCRIPTS = [
  'emulator.js',
  'nipplejs.js',
  'shaders.js',
  'storage.js',
  'gamepad.js',
  'GameManager.js',
  'socket.io.min.js',
  'compression.js'
];
const SUPPORTED_EXTENSIONS = new Set([
  'md', 'gen', 'bin', 'smd', 'mds', '68k', 'sms', 'gg', 'sg', 'sgd', 'zip', '7z'
]);
const DEMO_ROM = {
  name: 'ayther-homebrew-v0.1.0.bin',
  url: `${import.meta.env.BASE_URL}roms/ayther-homebrew-v0.1.0.bin`
};
const DEFAULT_CONTROLLERS = {
  0: {
    0: { value: 'k', value2: 'BUTTON_2' },
    1: { value: 'j', value2: 'BUTTON_1' },
    2: { value: 'm', value2: 'MODE' },
    3: { value: 'b', value2: 'START' },
    4: { value: 'w', value2: 'DPAD_UP' },
    5: { value: 's', value2: 'DPAD_DOWN' },
    6: { value: 'a', value2: 'DPAD_LEFT' },
    7: { value: 'd', value2: 'DPAD_RIGHT' },
    8: { value: 'l', value2: 'C' },
    9: { value: 'i', value2: 'Y' },
    10: { value: 'u', value2: 'X' },
    11: { value: 'o', value2: 'Z' }
  },
  1: {},
  2: {},
  3: {}
};

const $ = (selector) => document.querySelector(selector);
const els = {
  stageFrame: $('.stage-frame'),
  scene: $('#scene'),
  emulatorHost: $('#emulator'),
  emptyState: $('#empty-state'),
  emptyTitle: $('#empty-title'),
  emptyDescription: $('#empty-description'),
  romInput: $('#rom-input'),
  romName: $('#rom-name'),
  btnStart: $('#btn-start'),
  btnDemo: $('#btn-demo'),
  btnDemoPanel: $('#btn-demo-panel'),
  btnPause: $('#btn-pause'),
  btnReset: $('#btn-reset'),
  btnFullscreen: $('#btn-fullscreen'),
  btnExitFullscreen: $('#btn-exit-fullscreen'),
  btnHelp: $('#btn-help'),
  btnCloseHelp: $('#btn-close-help'),
  helpDialog: $('#help-dialog'),
  status: $('#status'),
  fps: $('#fps'),
  toast: $('#toast'),
  toggleCrt: $('#toggle-crt'),
  crtStrength: $('#crt-strength'),
  toggleOrbit: $('#toggle-orbit')
};

const stage = new StageScene(els.scene);
const state = {
  selectedRom: null,
  emulator: null,
  busy: false,
  runId: 0,
  assetsPromise: null,
  startTimeout: null,
  errorTimer: null,
  textureTimer: null,
  stateTimer: null,
  toastTimer: null
};

const EMPTY_TITLE = '插入 Mega Drive 卡带';
const EMPTY_DESCRIPTION = '选择本机 ROM，模拟器会加载 Genesis Plus GX 核心；画面将呈现在 3D 街机舞台中。';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function installFetchInterceptor() {
  if (window.__ejsFetchPatched) return;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input?.url;
    if (url?.includes('cdn.emulatorjs.org/stable/data/version.json')) {
      return Promise.resolve(
        new Response(JSON.stringify({ version: EJS_VERSION, current_version: EJS_VERSION }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
      );
    }
    return nativeFetch(input, init);
  };
  window.__ejsFetchPatched = true;
}

function installXhrInterceptor() {
  if (window.__ejsXhrPatched) return;
  const nativeOpen = XMLHttpRequest.prototype.open;
  const cacheToken = Date.now();
  const coreAssetPattern = /cores\/(?:reports\/genesis_plus_gx\.json|genesis_plus_gx(?:-legacy)?-wasm\.data)$/;

  XMLHttpRequest.prototype.open = function patchedOpen(method, url, ...rest) {
    if (typeof url === 'string' && coreAssetPattern.test(url)) {
      const separator = url.includes('?') ? '&' : '?';
      return nativeOpen.call(this, method, `${url}${separator}ejs=${cacheToken}`, ...rest);
    }
    return nativeOpen.call(this, method, url, ...rest);
  };
  window.__ejsXhrPatched = true;
}

async function preflightCoreAssets() {
  const coreUrl = `${DATA_PATH}cores/genesis_plus_gx-legacy-wasm.data`;
  let response;
  try {
    response = await fetch(coreUrl, { cache: 'no-store' });
  } catch (error) {
    throw new Error('无法访问本地模拟器核心文件，请确认预览服务仍在运行。');
  }
  if (!response.ok) {
    throw new Error(`模拟器核心文件加载失败（HTTP ${response.status}）。`);
  }
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer, 0, Math.min(6, buffer.byteLength));
  const is7z = bytes[0] === 0x37 && bytes[1] === 0x7a && bytes[2] === 0xbc && bytes[3] === 0xaf && bytes[4] === 0x27 && bytes[5] === 0x1c;
  if (!is7z || buffer.byteLength < 100000) {
    throw new Error('模拟器核心文件损坏或响应不完整，请强制刷新页面后重试。');
  }
}

function installCanvasCapturePatch() {
  if (window.__ejsCanvasCapturePatched) return;
  const nativeGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function patchedGetContext(type, attrs) {
    if ((type === 'webgl2' || type === 'webgl') && this.classList?.contains('ejs_canvas')) {
      return nativeGetContext.call(this, type, { ...(attrs || {}), preserveDrawingBuffer: true });
    }
    return nativeGetContext.call(this, type, attrs);
  };
  window.__ejsCanvasCapturePatched = true;
}

function loadStyle(href) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`link[data-ejs-asset="${href}"]`);
    if (existing) {
      resolve();
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.ejsAsset = href;
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`样式加载失败：${href}`)), { once: true });
    document.head.appendChild(link);
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-ejs-asset="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.ejsAsset = src;
    script.addEventListener('load', resolve, { once: true });
    script.addEventListener('error', () => reject(new Error(`脚本加载失败：${src}`)), { once: true });
    document.head.appendChild(script);
  });
}

function loadEmulatorAssets() {
  if (!state.assetsPromise) {
    const promise = (async () => {
      await loadStyle(`${DATA_PATH}emulator.css`);
      for (const file of EJS_SCRIPTS) {
        await loadScript(`${DATA_PATH}src/${file}`);
      }
      if (typeof window.EmulatorJS !== 'function') {
        throw new Error('EmulatorJS 运行时未正确加载。');
      }
    })();
    state.assetsPromise = promise.catch((error) => {
      state.assetsPromise = null;
      throw error;
    });
  }
  return state.assetsPromise;
}

async function loadLanguage() {
  try {
    const response = await fetch(`${DATA_PATH}localization/zh-CN.json`, { cache: 'no-store' });
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.warn('无法加载中文语言包，将使用 EmulatorJS 默认语言。', error);
    return null;
  }
}

function validateRomFile(file) {
  if (!file) throw new Error('请选择一个 ROM 文件。');
  const extension = file.name.toLowerCase().split('.').pop();
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw new Error(`不支持的文件类型：.${extension || '未知'}`);
  }
  if (file.size === 0) throw new Error('ROM 文件为空。');
  if (file.size > 64 * 1024 * 1024) throw new Error('ROM 文件超过 64 MB 限制。');
}

function setStatus(kind, text) {
  els.status.dataset.state = kind;
  els.status.textContent = text;
}

function showToast(message, kind = 'info') {
  clearTimeout(state.toastTimer);
  els.toast.textContent = message;
  els.toast.dataset.kind = kind;
  els.toast.hidden = false;
  state.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 4200);
}

function showEmptyState(visible) {
  els.emptyState.hidden = !visible;
}

function resetEmptyCopy() {
  els.emptyTitle.textContent = EMPTY_TITLE;
  els.emptyDescription.textContent = EMPTY_DESCRIPTION;
}

function setBusy(busy) {
  state.busy = busy;
  els.btnStart.disabled = busy || !state.selectedRom;
  els.btnDemo.disabled = busy;
  els.btnDemoPanel.disabled = busy;
  els.romInput.disabled = busy;
}

function setControlsRunning(running) {
  els.btnPause.disabled = !running;
  els.btnReset.disabled = !running;
}

function updateStartLabel() {
  els.btnStart.textContent = state.emulator?.started ? '重新加载 ROM' : '启动模拟器';
}

function updatePauseButton() {
  const paused = state.emulator?.paused ?? true;
  els.btnPause.textContent = paused ? '继续' : '暂停';
}

function clearRuntimeWatchers() {
  clearTimeout(state.startTimeout);
  clearInterval(state.errorTimer);
  clearTimeout(state.textureTimer);
  clearInterval(state.stateTimer);
  state.startTimeout = null;
  state.errorTimer = null;
  state.textureTimer = null;
  state.stateTimer = null;
}

function describeStartFailure(message) {
  if (/EJS_Runtime|EmulatorJS runtime|core report|core/i.test(message)) {
    return '模拟器核心加载失败。请强制刷新页面（Ctrl + F5）后重试，或清除本站 IndexedDB / 缓存。';
  }
  return message || '模拟器启动失败。';
}

function handleError(error) {
  console.error(error);
  clearRuntimeWatchers();
  stage.clearSource();
  els.stageFrame.classList.remove('texture-active');
  setControlsRunning(false);
  setBusy(false);
  updateStartLabel();
  setStatus('error', '加载失败');
  els.fps.textContent = 'WEBGL READY';
  els.emptyTitle.textContent = '加载失败';
  els.emptyDescription.textContent = error?.message || '请检查 ROM 文件或浏览器控制台。';
  showEmptyState(true);
  showToast(error?.message || '模拟器启动失败。', 'error');
}

function resetEmulatorHost() {
  els.emulatorHost.innerHTML = '';
  els.emulatorHost.className = 'emulator-host';
  els.emulatorHost.removeAttribute('style');
  window.EJS_emulator = null;
}

function prepareRomSelection(file) {
  try {
    validateRomFile(file);
    state.selectedRom = file;
    els.romName.textContent = file.name;
    els.btnStart.disabled = state.busy;
    if (state.emulator?.started) {
      updateStartLabel();
      showToast(`已选择 ${file.name}，点击「重新加载 ROM」切换卡带。`);
    } else {
      resetEmptyCopy();
      showEmptyState(true);
      setStatus('ready', 'ROM 已就绪');
    }
  } catch (error) {
    els.romInput.value = '';
    showToast(error.message, 'error');
  }
}

function watchTexture(emulator, runId) {
  clearTimeout(state.textureTimer);
  const startedAt = performance.now();
  const probe = document.createElement('canvas');
  probe.width = 32;
  probe.height = 32;
  const probeContext = probe.getContext('2d', { alpha: false, willReadFrequently: true });

  const hasVisibleFrame = () => {
    if (!emulator.canvas || !probeContext) return false;
    try {
      probeContext.drawImage(emulator.canvas, 0, 0, probe.width, probe.height);
      const pixels = probeContext.getImageData(0, 0, probe.width, probe.height).data;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index] + pixels[index + 1] + pixels[index + 2] > 24) return true;
      }
    } catch (error) {
      // The canvas may not be ready to read yet.
    }
    return false;
  };

  const check = () => {
    if (runId !== state.runId || state.emulator !== emulator) return;

    if (hasVisibleFrame()) {
      els.stageFrame.classList.add('texture-active');
      els.fps.textContent = 'TEXTURE';
      return;
    }

    // Keep the emulator canvas visible until the first real frame is rendered.
    els.stageFrame.classList.remove('texture-active');
    els.fps.textContent = 'WAITING FOR FRAME';

    if (performance.now() - startedAt > 15000) {
      els.fps.textContent = 'DIRECT CANVAS';
      showToast('纹理捕获超时，已回退为直接显示模拟器画面。', 'warn');
      return;
    }
    state.textureTimer = setTimeout(check, 120);
  };

  check();
}

function bindEmulatorEvents(emulator, runId) {
  emulator.on('ready', () => {
    if (runId !== state.runId) return;
    setStatus('loading', '正在启动 Genesis Plus GX...');
  });

  emulator.on('start', () => {
    if (runId !== state.runId) return;
    document.querySelectorAll('.ejs_menu_bar').forEach((bar) => {
      bar.classList.add('ejs_menu_bar_hidden');
    });
    clearTimeout(state.startTimeout);
    state.startTimeout = null;
    clearInterval(state.errorTimer);
    state.errorTimer = null;
    setBusy(false);
    setControlsRunning(true);
    updateStartLabel();
    updatePauseButton();
    showEmptyState(false);
    setStatus('running', '运行中');

    if (emulator.canvas) {
      stage.setSourceFromEmulator(emulator.canvas);
      watchTexture(emulator, runId);
    }

    clearInterval(state.stateTimer);
    state.stateTimer = setInterval(() => {
      if (runId !== state.runId || state.emulator !== emulator || !emulator.started) return;
      updatePauseButton();
      if (emulator.paused) {
        setStatus('ready', '已暂停');
      } else if (els.status.dataset.state !== 'running') {
        setStatus('running', '运行中');
      }
    }, 250);
  });

  emulator.on('exit', () => {
    if (runId !== state.runId || state.emulator !== emulator) return;
    clearRuntimeWatchers();
    stage.clearSource();
    els.stageFrame.classList.remove('texture-active');
    setControlsRunning(false);
    setBusy(false);
    updateStartLabel();
    setStatus('idle', '等待 ROM');
    els.fps.textContent = 'WEBGL READY';
  });

  state.errorTimer = setInterval(() => {
    if (runId !== state.runId || state.emulator !== emulator) {
      clearInterval(state.errorTimer);
      return;
    }
    if (emulator.failedToStart) {
      clearInterval(state.errorTimer);
      state.errorTimer = null;
      const message = emulator.textElem?.textContent?.trim() || '模拟器启动失败。';
      try {
        emulator.gamepad?.terminate();
      } catch (error) {
        // Ignore teardown errors from a failed instance.
      }
      state.emulator = null;
      resetEmulatorHost();
      handleError(new Error(describeStartFailure(message)));
      return;
    }
    if (emulator.started) {
      clearInterval(state.errorTimer);
    }
  }, 150);

  state.startTimeout = setTimeout(() => {
    if (runId === state.runId && state.emulator === emulator && !emulator.started) {
      handleError(new Error('模拟器启动超时，请检查浏览器控制台。'));
    }
  }, 30000);
}

async function startEmulator(file, alreadyBusy = false) {
  if (!file || (state.busy && !alreadyBusy)) return;

  state.runId += 1;
  const runId = state.runId;
  if (!alreadyBusy) setBusy(true);
  setControlsRunning(false);
  setStatus('loading', '加载模拟器...');

  try {
    if (state.emulator) {
      const oldEmulator = state.emulator;
      state.emulator = null;
      window.EJS_emulator = null;
      clearRuntimeWatchers();
      stage.clearSource();
      els.stageFrame.classList.remove('texture-active');
      els.fps.textContent = 'WEBGL READY';
      try {
        oldEmulator.gamepad?.terminate();
      } catch (error) {
        // Ignore teardown errors from an already stopped instance.
      }
      try {
        oldEmulator.callEvent('exit');
      } catch (error) {
        // Ignore teardown errors from an already stopped instance.
      }
      els.emulatorHost.innerHTML = '';
      await delay(1100);
      if (runId !== state.runId) return;
    }

    resetEmptyCopy();
    showEmptyState(false);

    const [langJson, romBuffer] = await Promise.all([
      loadEmulatorAssets().then(loadLanguage),
      file.arrayBuffer()
    ]);
    if (runId !== state.runId) return;

    const romData = new Uint8Array(romBuffer);
    if (romData.byteLength === 0) throw new Error('ROM 文件为空。');

    setStatus('loading', '正在加载 Genesis Plus GX 核心...');
    await preflightCoreAssets();
    if (runId !== state.runId) return;

    const config = {
      gameUrl: romData,
      dataPath: DATA_PATH,
      system: 'segaMD',
      gameName: file.name,
      color: '#4dd8ff',
      volume: 0.5,
      startOnLoad: true,
      fullscreenOnLoad: false,
      disableCue: true,
      disableDatabases: true,
      disableLocalStorage: true,
      threads: false,
      forceLegacyCores: false,
      noAutoFocus: false,
      videoRotation: 0,
      controlScheme: 'segaMD',
      backgroundColor: '#000000',
      defaultControllers: DEFAULT_CONTROLLERS,
      buttonOpts: {
        fullscreen: false,
        netplay: false,
        diskButton: false
      },
      shaders: {}
    };

    if (langJson) {
      config.language = 'zh-CN';
      config.langJson = langJson;
    }

    installFetchInterceptor();
    installXhrInterceptor();
    installCanvasCapturePatch();

    const emulator = new window.EmulatorJS('#emulator', config);
    state.emulator = emulator;
    window.EJS_emulator = emulator;
    bindEmulatorEvents(emulator, runId);
  } catch (error) {
    if (runId === state.runId) {
      state.emulator = null;
      resetEmulatorHost();
      handleError(error);
    }
  }
}

async function loadDemoRom() {
  if (state.busy) return;
  setBusy(true);
  setStatus('loading', '正在读取演示 ROM...');

  try {
    const response = await fetch(DEMO_ROM.url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`演示 ROM 加载失败（HTTP ${response.status}）`);
    const blob = await response.blob();
    const file = new File([blob], DEMO_ROM.name, { type: 'application/octet-stream' });
    state.selectedRom = file;
    els.romName.textContent = file.name;
    await startEmulator(file, true);
  } catch (error) {
    handleError(error);
  }
}

function togglePause() {
  const emulator = state.emulator;
  if (!emulator?.started) return;

  if (emulator.paused) {
    emulator.play();
    setStatus('running', '运行中');
  } else {
    emulator.pause();
    setStatus('ready', '已暂停');
  }
  updatePauseButton();
}

function resetGame() {
  const emulator = state.emulator;
  if (!emulator?.started || !emulator.gameManager) return;

  try {
    emulator.gameManager.restart();
    if (emulator.paused) emulator.play();
    updatePauseButton();
    setStatus('running', '运行中');
    showToast('游戏已重置。');
  } catch (error) {
    showToast(`重置失败：${error.message}`, 'error');
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (els.stageFrame.requestFullscreen) {
      await els.stageFrame.requestFullscreen();
    } else {
      showToast('当前浏览器不支持全屏 API。', 'warn');
    }
  } catch (error) {
    showToast(`无法切换全屏：${error.message}`, 'error');
  }
}

function bindUi() {
  els.romInput.addEventListener('change', () => {
    const file = els.romInput.files?.[0];
    if (!file) return;
    prepareRomSelection(file);
    els.romInput.value = '';
  });

  els.btnStart.addEventListener('click', () => {
    if (state.selectedRom) startEmulator(state.selectedRom);
  });

  els.btnDemo.addEventListener('click', loadDemoRom);
  els.btnDemoPanel.addEventListener('click', loadDemoRom);
  els.btnPause.addEventListener('click', togglePause);
  els.btnReset.addEventListener('click', resetGame);
  els.btnFullscreen.addEventListener('click', toggleFullscreen);
  els.btnExitFullscreen.addEventListener('click', toggleFullscreen);

  els.btnHelp.addEventListener('click', () => els.helpDialog.showModal());
  els.btnCloseHelp.addEventListener('click', () => els.helpDialog.close());
  els.helpDialog.addEventListener('click', (event) => {
    if (event.target === els.helpDialog) els.helpDialog.close();
  });

  els.toggleCrt.addEventListener('change', () => {
    stage.setCrtEnabled(els.toggleCrt.checked);
  });
  els.crtStrength.addEventListener('input', () => {
    stage.setCrtStrength(els.crtStrength.value);
  });
  els.toggleOrbit.addEventListener('change', () => {
    stage.setAutoOrbit(els.toggleOrbit.checked);
  });

  document.addEventListener('fullscreenchange', () => {
    const active = document.fullscreenElement === els.stageFrame;
    els.btnFullscreen.textContent = active ? '退出全屏' : '全屏游戏画面';
    els.btnExitFullscreen.hidden = !active;
  });

  window.addEventListener('beforeunload', () => {
    try {
      state.emulator?.gamepad?.terminate();
    } catch (error) {
      // Ignore unload cleanup errors.
    }
  });
}

stage.setCrtEnabled(els.toggleCrt.checked);
stage.setCrtStrength(els.crtStrength.value);
stage.setAutoOrbit(els.toggleOrbit.checked);
bindUi();

if (new URLSearchParams(window.location.search).get('demo') === '1') {
  window.addEventListener('load', () => {
    loadDemoRom();
  }, { once: true });
}

















