import React, {useLayoutEffect, useRef} from 'react';
import {continueRender, delayRender, useCurrentFrame, useVideoConfig} from 'remotion';
import {POST_FRAG, VERT} from './post';

export type UniformValue = number | number[];
export type Uniforms = Record<string, UniformValue>;

type Ctx = {
	gl: WebGL2RenderingContext;
	sceneProg: WebGLProgram;
	postProg: WebGLProgram;
	fbo: WebGLFramebuffer;
	tex: WebGLTexture;
	w: number;
	h: number;
	floatTarget: boolean;
};

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
	const s = gl.createShader(type)!;
	gl.shaderSource(s, src);
	gl.compileShader(s);
	if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
		throw new Error('Shader compile error: ' + gl.getShaderInfoLog(s) + '\n' + src);
	}
	return s;
};

const link = (gl: WebGL2RenderingContext, frag: string) => {
	const p = gl.createProgram()!;
	gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
	gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
		throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
	}
	return p;
};

const infoCache = new WeakMap<WebGLProgram, Map<string, {type: number; size: number}>>();
const uniformInfo = (gl: WebGL2RenderingContext, prog: WebGLProgram) => {
	let m = infoCache.get(prog);
	if (!m) {
		m = new Map();
		const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
		for (let k = 0; k < n; k++) {
			const u = gl.getActiveUniform(prog, k)!;
			m.set(u.name.replace(/\[0\]$/, ''), {type: u.type, size: u.size});
		}
		infoCache.set(prog, m);
	}
	return m;
};

const setUniforms = (gl: WebGL2RenderingContext, prog: WebGLProgram, u: Uniforms) => {
	const info = uniformInfo(gl, prog);
	for (const [name, v] of Object.entries(u)) {
		const inf = info.get(name);
		if (!inf) continue; // optimised out
		const loc = gl.getUniformLocation(prog, inf.size > 1 ? name + '[0]' : name);
		if (loc === null) continue;
		const arr = typeof v === 'number' ? [v] : v;
		if (inf.type === gl.FLOAT_VEC4) gl.uniform4fv(loc, arr);
		else if (inf.type === gl.FLOAT_VEC3) gl.uniform3fv(loc, arr);
		else if (inf.type === gl.FLOAT_VEC2) gl.uniform2fv(loc, arr);
		else gl.uniform1fv(loc, arr);
	}
};

const makeTarget = (gl: WebGL2RenderingContext, w: number, h: number) => {
	// Half-float render target (needed for banding-free soft gradients); fall back to RGBA8 if unavailable.
	const floatTarget = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
	const tex = gl.createTexture()!;
	gl.bindTexture(gl.TEXTURE_2D, tex);
	if (floatTarget) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
	else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const fbo = gl.createFramebuffer()!;
	gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
	if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
		throw new Error('Half-float framebuffer incomplete');
	}
	return {tex, fbo, floatTarget};
};

/**
 * Deterministic two-pass WebGL2 renderer. Every uniform is a pure function of the current frame:
 * no requestAnimationFrame, no clocks, no random.
 * Pass 1: scene shader -> half-float texture. Pass 2: post (tone, vignette, grain, dither) -> canvas.
 * Shaders work in composition pixels (width x height of the composition), whatever the output scale.
 */
export const GLScene: React.FC<{
	sceneFrag: string;
	sceneUniforms: (frame: number, fps: number) => Uniforms;
	postUniforms: Uniforms;
	/** Added to the current frame: used by the LookDev stills to render a chosen moment. */
	frameOffset?: number;
	/** Composition fps (<Still> reports fps=1, so scenes pass the real value). */
	fps: number;
}> = ({sceneFrag, sceneUniforms, postUniforms, frameOffset = 0, fps}) => {
	const frame = useCurrentFrame() + frameOffset;
	const {width, height} = useVideoConfig();
	const canvasRef = useRef<HTMLCanvasElement>(null); // visible 2D canvas
	const glCanvasRef = useRef<HTMLCanvasElement | null>(null); // off-screen WebGL canvas
	const ctxRef = useRef<Ctx | null>(null);

	useLayoutEffect(() => {
		const out = canvasRef.current!;
		const dpr = window.devicePixelRatio || 1;
		const w = Math.round(width * dpr);
		const h = Math.round(height * dpr);
		if (!glCanvasRef.current) glCanvasRef.current = document.createElement('canvas');
		const canvas = glCanvasRef.current;
		if (canvas.width !== w || canvas.height !== h || out.width !== w || out.height !== h) {
			canvas.width = w;
			canvas.height = h;
			out.width = w;
			out.height = h;
			ctxRef.current = null;
		}
		if (!ctxRef.current) {
			const gl = canvas.getContext('webgl2', {
				antialias: false,
				alpha: false,
				depth: false,
				stencil: false,
				preserveDrawingBuffer: true,
				powerPreference: 'high-performance',
			});
			if (!gl) throw new Error('WebGL2 not available (render with --gl=angle)');
			const {tex, fbo, floatTarget} = makeTarget(gl, w, h);
			ctxRef.current = {
				gl,
				sceneProg: link(gl, sceneFrag),
				postProg: link(gl, POST_FRAG),
				fbo,
				tex,
				w,
				h,
				floatTarget,
			};
		}
		const {gl, sceneProg, postProg, fbo, tex} = ctxRef.current;
		const common: Uniforms = {
			uRes: [w, h],
			uScale: w / width, // buffer pixels per composition pixel
			uFrame: frame,
			uTime: frame / fps,
		};
		// pass 1
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.viewport(0, 0, w, h);
		gl.useProgram(sceneProg);
		setUniforms(gl, sceneProg, {...common, ...sceneUniforms(frame, fps)});
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		// pass 2
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, w, h);
		gl.useProgram(postProg);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.uniform1i(gl.getUniformLocation(postProg, 'uScene'), 0);
		setUniforms(gl, postProg, {...common, ...postUniforms});
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.finish();
		// Force the software-GL pipeline to complete, then hold the render until the browser has presented the
		// canvas (two animation frames). rAF is used only to wait for presentation: it never drives visuals.
		gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
		// Synchronous copy into the visible 2D canvas: the page never shows a half-presented WebGL surface.
		const c2d = out.getContext('2d', {alpha: false})!;
		c2d.imageSmoothingEnabled = false;
		c2d.drawImage(canvas, 0, 0);
		const handle = delayRender('present canvas', {timeoutInMilliseconds: 60000});
		requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
	}, [frame, width, height, fps, sceneFrag, sceneUniforms, postUniforms]);

	useLayoutEffect(
		() => () => {
			const c = ctxRef.current;
			if (c) c.gl.getExtension('WEBGL_lose_context')?.loseContext();
			ctxRef.current = null;
		},
		[],
	);

	return <canvas ref={canvasRef} style={{width, height, display: 'block', background: '#000'}} />;
};

export const hex = (h: string): number[] => {
	const n = parseInt(h.replace('#', ''), 16);
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
