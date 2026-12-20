import * as THREE from 'three';

const DEFAULT_CAMERA = { x: 0, y: 0.16 };
const PLANE_SIZE = { width: 4.8, height: 3.6 };
const TEXTURE_SIZE = { width: 640, height: 480 };
const CAMERA_FOV = 42;

const VERTEX_SHADER = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D tDiffuse;
  uniform float uCrtEnabled;
  uniform float uCrtStrength;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    vec3 color = texture2D(tDiffuse, uv).rgb;

    if (uCrtEnabled > 0.5) {
      float scanline = 0.5 + 0.5 * sin(uv.y * 3.14159265 * 240.0 + uTime * 2.0);
      float scanMask = 0.88 + 0.12 * scanline;
      color *= mix(1.0, scanMask, uCrtStrength);

      float vignette = 1.0 - smoothstep(0.34, 0.86, distance(uv, vec2(0.5)));
      color *= mix(1.0, 0.72 + 0.28 * vignette, uCrtStrength);

      float chroma = sin(uv.y * 120.0 + uTime * 3.0) * 0.008 * uCrtStrength;
      color.r += chroma;
      color.b -= chroma;
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export class StageScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.autoOrbit = true;
    this.crtEnabled = false;
    this.crtStrength = 0.45;
    this.frame = null;
    this.mesh = null;
    this.screenMaterial = null;
    this.texture = null;
    this.textureCanvas = null;
    this.textureContext = null;
    this.sourceCanvas = null;
    this.hasSource = false;
    this.copiedFrames = 0;
    this.baseCameraZ = 5.75;
    this.cameraTarget = new THREE.Vector3(0, 0.04, 0);

    this.initRenderer();
    this.initScene();
    this.initLights();
    this.initStage();
    this.initEvents();
    this.resize();
    this.animate();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x000000, 0);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050912, 0.06);
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
    this.camera.position.set(DEFAULT_CAMERA.x, DEFAULT_CAMERA.y, this.baseCameraZ);
    this.camera.lookAt(this.cameraTarget);
  }

  initLights() {
    const ambient = new THREE.AmbientLight(0x8fb8ff, 0.8);
    const key = new THREE.DirectionalLight(0x8de4ff, 2.2);
    key.position.set(-3, 4, 5);
    const rim = new THREE.PointLight(0xff4fa3, 18, 14, 2);
    rim.position.set(4, -1, 3);
    const warm = new THREE.PointLight(0xffc857, 10, 10, 2);
    warm.position.set(-4, 2, 2);
    this.scene.add(ambient, key, rim, warm);
  }

  initStage() {
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 8),
      new THREE.MeshBasicMaterial({ color: 0x07101d, transparent: true, opacity: 0.35 })
    );
    backdrop.position.z = -2.4;
    this.scene.add(backdrop);

    const grid = new THREE.GridHelper(18, 18, 0x1c5e92, 0x102d4a);
    grid.position.set(0, -2.42, -1.8);
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    this.scene.add(grid);

    const frameGeometry = new THREE.BoxGeometry(PLANE_SIZE.width + 0.24, PLANE_SIZE.height + 0.24, 0.18);
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x0c1a2d,
      metalness: 0.72,
      roughness: 0.25,
      emissive: 0x0a2942,
      emissiveIntensity: 0.5
    });
    this.frame = new THREE.Mesh(frameGeometry, frameMaterial);
    this.frame.position.z = -0.09;
    this.scene.add(this.frame);

    this.blackTexture = new THREE.DataTexture(new Uint8Array([2, 5, 10, 255]), 1, 1);
    this.blackTexture.needsUpdate = true;

    this.screenMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.blackTexture },
        uCrtEnabled: { value: 0 },
        uCrtStrength: { value: 0.45 },
        uTime: { value: 0 }
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: false,
      depthWrite: false,
      toneMapped: false
    });

    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PLANE_SIZE.width, PLANE_SIZE.height),
      this.screenMaterial
    );
    this.mesh.position.z = 0.012;
    this.scene.add(this.mesh);

    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(PLANE_SIZE.width + 0.3, PLANE_SIZE.height + 0.3, 0.12)),
      new THREE.LineBasicMaterial({ color: 0x4dd8ff, transparent: true, opacity: 0.38 })
    );
    border.position.z = -0.03;
    this.scene.add(border);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(PLANE_SIZE.width + 1.15, PLANE_SIZE.height + 1.15),
      new THREE.MeshBasicMaterial({ color: 0x2275ff, transparent: true, opacity: 0.08, depthWrite: false })
    );
    glow.position.z = -0.18;
    this.scene.add(glow);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.85, 0.18, 48),
      new THREE.MeshStandardMaterial({ color: 0x091727, metalness: 0.7, roughness: 0.32 })
    );
    base.position.set(0, -2.38, 0.15);
    this.scene.add(base);
  }

  initEvents() {
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);

    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas);
    }

    this.animate = () => {
      this.animationFrame = requestAnimationFrame(this.animate);
      this.update();
      this.render();
    };
  }

  resize() {
    const width = this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || window.innerHeight;
    if (!width || !height) return;

    this.renderer.setSize(width, height, false);
    const aspect = width / Math.max(height, 1);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    const halfFov = THREE.MathUtils.degToRad(CAMERA_FOV / 2);
    const tanHalfFov = Math.tan(halfFov);
    const fitHeight = PLANE_SIZE.height / (0.82 * 2 * tanHalfFov);
    const fitWidth = PLANE_SIZE.width / (0.80 * 2 * tanHalfFov * aspect);
    this.baseCameraZ = Math.max(fitHeight, fitWidth);
  }

  setSourceCanvas(canvas) {
    this.textureCanvas = canvas;
    this.textureContext = canvas.getContext('2d', { alpha: false });
    if (this.textureContext) this.textureContext.imageSmoothingEnabled = false;

    this.texture?.dispose();
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.needsUpdate = true;

    this.screenMaterial.uniforms.tDiffuse.value = this.texture;
  }

  setSourceFromEmulator(emulatorCanvas) {
    if (!emulatorCanvas) return;

    const target = document.createElement('canvas');
    target.width = TEXTURE_SIZE.width;
    target.height = TEXTURE_SIZE.height;

    this.setSourceCanvas(target);
    this.sourceCanvas = emulatorCanvas;
    this.hasSource = true;
    this.copiedFrames = 0;
  }

  clearSource() {
    this.sourceCanvas = null;
    this.hasSource = false;
    this.copiedFrames = 0;
    this.screenMaterial.uniforms.tDiffuse.value = this.blackTexture;
    this.texture?.dispose();
    this.texture = null;
    this.textureCanvas = null;
    this.textureContext = null;
  }

  get isTextureReady() {
    return this.hasSource && this.copiedFrames > 0;
  }

  update() {
    this.timer.update();
    const elapsed = this.timer.getElapsed();
    this.screenMaterial.uniforms.uTime.value = elapsed;

    if (this.autoOrbit) {
      this.camera.position.x = Math.sin(elapsed * 0.18) * 0.34;
      this.camera.position.y = DEFAULT_CAMERA.y + Math.sin(elapsed * 0.22) * 0.10;
      this.camera.position.z = this.baseCameraZ + Math.sin(elapsed * 0.14) * 0.10;
    } else {
      this.camera.position.x += (DEFAULT_CAMERA.x - this.camera.position.x) * 0.04;
      this.camera.position.y += (DEFAULT_CAMERA.y - this.camera.position.y) * 0.04;
      this.camera.position.z += (this.baseCameraZ - this.camera.position.z) * 0.04;
    }
    this.camera.lookAt(this.cameraTarget);

    if (this.sourceCanvas && this.textureContext && this.textureCanvas) {
      try {
        this.textureContext.drawImage(
          this.sourceCanvas,
          0,
          0,
          this.textureCanvas.width,
          this.textureCanvas.height
        );
        this.texture.needsUpdate = true;
        this.copiedFrames += 1;
      } catch (error) {
        // Keep the previous frame if the emulator canvas is between frames.
      }
    }
  }

  setCrtEnabled(enabled) {
    this.crtEnabled = Boolean(enabled);
    this.screenMaterial.uniforms.uCrtEnabled.value = this.crtEnabled ? 1 : 0;
  }

  setCrtStrength(value) {
    this.crtStrength = Math.min(1, Math.max(0, Number(value) || 0));
    this.screenMaterial.uniforms.uCrtStrength.value = this.crtStrength;
  }

  setAutoOrbit(enabled) {
    this.autoOrbit = Boolean(enabled);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener('resize', this.onResize);
    this.resizeObserver?.disconnect();
    this.timer.disconnect();
    cancelAnimationFrame(this.animationFrame);
    this.texture?.dispose();
    this.blackTexture?.dispose();
    this.renderer.dispose();
  }
}



