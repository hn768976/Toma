import { Pass } from "postprocessing";
import {
  AdditiveBlending,
  Camera,
  Color,
  HalfFloatType,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

const quadVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const quadFS = `uniform sampler2D tMap; uniform float uW; varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(tMap, vUv).rgb * uW, 1.0); }`;

// Replaces RenderPass. Renders the scene normally, or, when sub-frame setters are given,
// renders it once per sub-frame (camera moved along its path inside the shutter interval),
// averages the HDR colour, and keeps the centre sub-frame's depth for depth of field.
// Fully deterministic: the sub-frame times come from the frame number, not from a clock.
export class AccumRenderPass extends Pass {
  subframes: (() => void)[] = [];
  center: () => void = () => {};
  private sum = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  private tmp = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: true });
  private quadScene = new Scene();
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: Mesh;
  private addMat = new ShaderMaterial({
    uniforms: { tMap: { value: null }, uW: { value: 1 } },
    vertexShader: quadVS,
    fragmentShader: quadFS,
    blending: AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  private copyMat = new ShaderMaterial({
    uniforms: { tMap: { value: null }, uW: { value: 1 } },
    vertexShader: quadVS,
    fragmentShader: quadFS,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });

  constructor(
    private readonly scn: Scene,
    private readonly cam: Camera,
  ) {
    super("AccumRenderPass");
    this.needsSwap = false;
    // let the composer copy this pass's depth into its stable depth texture (for depth of field)
    (this as unknown as { needsDepthBlit: boolean }).needsDepthBlit = true;
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.addMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  setSize(width: number, height: number) {
    this.sum.setSize(width, height);
    this.tmp.setSize(width, height);
  }

  render(renderer: WebGLRenderer, inputBuffer: WebGLRenderTarget | null) {
    const n = this.subframes.length;
    if (n > 1) {
      // the sum must start from black, not from the renderer's clear colour
      const prevColor = new Color();
      renderer.getClearColor(prevColor);
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 1);
      renderer.setRenderTarget(this.sum);
      renderer.clear(true, false, false);
      renderer.setClearColor(prevColor, prevAlpha);
      for (const apply of this.subframes) {
        apply();
        renderer.setRenderTarget(this.tmp);
        renderer.clear(true, true, false);
        renderer.render(this.scn, this.cam);
        this.quad.material = this.addMat;
        this.addMat.uniforms.tMap.value = this.tmp.texture;
        this.addMat.uniforms.uW.value = 1 / n;
        renderer.setRenderTarget(this.sum);
        renderer.render(this.quadScene, this.quadCam);
      }
    }
    this.center();
    renderer.setRenderTarget(this.renderToScreen ? null : inputBuffer);
    renderer.clear(true, true, false);
    renderer.render(this.scn, this.cam);
    if (n > 1) {
      this.quad.material = this.copyMat;
      this.copyMat.uniforms.tMap.value = this.sum.texture;
      renderer.render(this.quadScene, this.quadCam);
    }
  }

  dispose() {
    this.sum.dispose();
    this.tmp.dispose();
    super.dispose();
  }
}
