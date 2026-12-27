// The folded table card in 3D. This is the drawing code of the card designer
// (public/arrive/card/index.html), without its editor. The shader and the shape
// of the card are the same there and here: if you change one, change the other.

const VS = `attribute vec3 p,n;attribute vec3 q;uniform mat4 m;varying vec3 P,N,Q;void main(){P=p;N=n;Q=q;gl_Position=m*vec4(p,1.);}`;

// Light: one soft window light and the light of the room. Each point looks at both
// through the 4 panels of the card, so the shadows come from the real shape.
const FS = `precision highp float;varying vec3 P,N,Q;uniform vec3 O[4],A[4],B[4],flat3;uniform sampler2D F,K;uniform float count;uniform int ground;uniform vec3 back;uniform vec2 turn;
float hit(vec3 o,vec3 d){float v=1.;for(int i=0;i<4;i++){vec3 n=cross(A[i],B[i]);float k=dot(n,d);if(abs(k)<1e-5)continue;float t=dot(O[i]-o,n)/k;if(t<.004)continue;
vec3 r=o+t*d-O[i];float a=dot(r,A[i])/dot(A[i],A[i]),b=dot(r,B[i])/dot(B[i],B[i]),s=.01+min(t,1.)*.09;
v*=1.-smoothstep(-s,s,a)*smoothstep(-s,s,1.-a)*smoothstep(-s,s,b)*smoothstep(-s,s,1.-b);}return v;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
vec3 table(vec2 p){if(ground==0)return vec3(.80,.77,.73);if(ground==2)return vec3(.055,.05,.06);
float plank=floor(p.y*.9),x=p.x*.55+plank*3.7;float g=noise(vec2(x*2.2,p.y*26.+noise(vec2(x*1.4,p.y*5.))*5.));float r=noise(vec2(x*.6,p.y*3.+plank*9.));
vec3 c=mix(vec3(.36,.17,.075),vec3(.56,.31,.15),g*.55+r*.45);float e=abs(fract(p.y*.9)-.5);return c*(.72+.28*smoothstep(.5,.488,e))*(.93+.1*noise(vec2(plank*7.,1.)));}
// The light and the table stay where they are, and the card turns on the table.
vec3 spin(vec3 v){return vec3(v.x*turn.x-v.z*turn.y,v.y,v.x*turn.y+v.z*turn.x);}
vec3 unspin(vec3 v){return vec3(v.x*turn.x+v.z*turn.y,v.y,v.z*turn.x-v.x*turn.y);}
void main(){vec3 n=normalize(N),c;float id=Q.z;
if(id<.5)c=vec3(.86,.85,.83);else if(id<1.5)c=pow(texture2D(F,Q.xy).rgb,vec3(2.2));else if(id<2.5)c=pow(texture2D(K,Q.xy).rgb,vec3(2.2));else if(id<3.5)c=flat3;else c=table(spin(P).xz);
vec3 o=P+n*.004,L=normalize(unspin(vec3(-.6,1.2,1.05))),U=normalize(cross(L,vec3(0,1,0))),V=cross(L,U);
vec3 u=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),w=cross(n,u);
float key=0.,sky=0.;
for(int i=0;i<40;i++){float f=float(i);if(f>=count)break;float k=(f+.5)/count,a=f*2.39996;vec2 d=sqrt(k)*vec2(cos(a),sin(a));
vec3 l=normalize(L+(U*d.x+V*d.y)*.3);key+=max(dot(n,l),0.)*hit(o,l);
vec3 h=u*d.x+w*d.y+n*sqrt(1.-k);sky+=hit(o,h)*mix(.55,1.,smoothstep(-.3,.3,h.y));}
key/=count;sky/=count;
vec3 r=c*(key*vec3(.74,.72,.68)+sky*vec3(.40,.405,.41)+.10);
if(id>3.5){float d=length(P.xz);r=mix(r,back,smoothstep(2.6,6.5,d));}
gl_FragColor=vec4(pow(clamp(r,0.,1.),vec3(1./2.2)),1.);}`;

/** What the card stands on: the kind of table, and the tone behind it in light values. */
const TABLES = { light: [0, [.74, .71, .67]], wood: [1, [.33, .18, .095]], dark: [2, [.05, .046, .055]] } as const;
export type Table = keyof typeof TABLES;

/** The medium card of the designer. 1 unit is 100 mm: width, height of a side, base and glue tab. */
const W = .85, H = 1.08, BASE = .54, TAB = .12;

export interface View { yaw: number; pitch: number; /** 0 is the flat sheet, 1 is the card on the table */ fold: number }
type Vec = [number, number, number];
type Point = [number, number];
interface Panel { y: number; z: number; sign: number; t0: number; t1: number; dy: number; dz: number; len: number; id: number; ny: number; nz: number; w: number; tag: string }

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
export const ease = (a: number, b: number, x: number): number => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const linear = (hex: string): Vec => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as Vec;

/** The card at any moment of the fold. y is up, z comes to you, the top fold is at z = 0. */
function shape(fold: number): Panel[] {
  const end = Math.PI / 2 - Math.asin(BASE / 2 / H);
  const phi = end * ease(0, .75, fold);
  const turnTab = (Math.PI - end - .02) * ease(.2, .7, fold);
  const turnBase = (Math.PI - end) * ease(.4, 1, fold);
  const panel = (z: number, y: number, sign: number, angle: number, len: number, id: number, tag: string, t0: number, t1: number): Panel =>
    ({ y, z, sign, t0, t1, dy: Math.sin(angle), dz: sign * Math.cos(angle), len, id, ny: Math.cos(angle), nz: -sign * Math.sin(angle), w: W, tag });
  const front = panel(0, 0, 1, -phi, H, 1, 'front', 2 * phi, turnBase);
  const back = panel(0, 0, -1, -phi, H, 2, 'back', 2 * phi, turnTab);
  const base = panel(front.z + front.dz * H, front.dy * H, 1, -phi - turnBase, BASE, 3, 'base', turnBase, 0);
  const tab = panel(back.z + back.dz * H, back.dy * H, -1, -phi - turnTab, TAB, 0, 'tab', turnTab, 0);
  const all = [front, back, base, tab];
  const low = Math.min(...all.flatMap((p) => [p.y, p.y + p.dy * p.len])) - .006;
  all.forEach((p) => { p.y -= low; });
  if (fold === 1) tab.y += .0045; // the tab lies on the base, inside
  return all;
}

/** Each panel has the thickness of the paper. At a fold, the inside is shorter than the outside, so panels never cross. */
function mesh(panels: Panel[]): Float32Array {
  const v: number[] = [];
  const T = .0035;
  const none: Point[] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const quad = (a: Vec, b: Vec, c: Vec, d: Vec, n: Vec, uv: Point[], id: number) => {
    for (const [p, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]] as [Vec, number][]) v.push(...p, ...n, ...uv[i], id);
  };
  for (const p of panels) {
    const i0 = T * Math.tan(p.t0 / 2), i1 = p.len - T * Math.tan(p.t1 / 2);
    const x = p.w / 2, x2 = p.tag === 'tab' ? x * .86 : x;
    const at = (X: number, l: number, o: number): Vec => [X, p.y + p.dy * l + p.ny * o, p.z + p.dz * l + p.nz * o];
    const n: Vec = [0, p.ny, p.nz], m: Vec = [0, -p.ny, -p.nz];
    // Outside, printed. Seen from outside, the back has its left at +x.
    const L = p.sign > 0 ? 0 : 1, R = 1 - L;
    quad(at(-x, 0, 0), at(x, 0, 0), at(x2, p.len, 0), at(-x2, p.len, 0), n, [[L, 1], [R, 1], [R, 0], [L, 0]], p.id);
    quad(at(-x, i0, -T), at(x, i0, -T), at(x2, i1, -T), at(-x2, i1, -T), m, none, 0);
    quad(at(x, 0, 0), at(x, i0, -T), at(x2, i1, -T), at(x2, p.len, 0), [1, 0, 0], none, 0);
    quad(at(-x, 0, 0), at(-x, i0, -T), at(-x2, i1, -T), at(-x2, p.len, 0), [-1, 0, 0], none, 0);
    if (!p.t1) quad(at(-x2, p.len, 0), at(x2, p.len, 0), at(x2, p.len, -T), at(-x2, p.len, -T), [0, p.dy, p.dz], none, 0);
  }
  const g = 14;
  quad([-g, 0, -g], [g, 0, -g], [g, 0, g], [-g, 0, g], [0, 1, 0], none, 4);
  return new Float32Array(v);
}

/** Draws one card on one canvas. Throws when the browser has no WebGL. */
export class Scene {
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private table: Table;
  private flat: Vec;

  /** `sides` are the front and the back. `paper` is the color of the base, the part under the card. */
  constructor(canvas: HTMLCanvasElement, sides: CanvasImageSource[], paper: string, table: Table) {
    const gl = canvas.getContext('webgl', { antialias: true });
    if (!gl) throw Error('no WebGL');
    this.gl = gl;
    this.table = table;
    this.flat = linear(paper);
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('shader');
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    ['p', 'n', 'q'].forEach((name, i) => {
      const place = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 36, i * 12);
    });
    for (const n of ['m', 'O', 'A', 'B', 'flat3', 'count', 'ground', 'back', 'turn']) this.at[n] = gl.getUniformLocation(program, /[OAB]/.test(n) ? `${n}[0]` : n);
    gl.uniform1i(gl.getUniformLocation(program, 'F'), 0);
    gl.uniform1i(gl.getUniformLocation(program, 'K'), 1);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    sides.forEach((side, i) => {
      // Square, so that every phone can make small versions of it.
      const square = document.createElement('canvas');
      square.width = square.height = 1024;
      square.getContext('2d')!.drawImage(side, 0, 0, 1024, 1024);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, square);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    });
  }

  /** Draws the card. `count` is how many times each point looks at the light, 40 at most: more is finer and slower. */
  render(width: number, height: number, view: View, count: number): void {
    const { gl, at } = this;
    const panels = shape(view.fold);
    const k = ease(.1, .9, view.fold), fov = .5, aspect = width / height;
    const ys = panels.flatMap((p) => [p.y, p.y + p.dy * p.len]), zs = panels.flatMap((p) => [p.z, p.z + p.dz * p.len]);
    const y0 = Math.min(...ys), y1 = Math.max(...ys), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const R = Math.hypot(W, y1 - y0, z1 - z0) * .47;
    const pitch = Math.min(1.5, view.pitch + (1 - k) * .62), e = 1 / Math.tan(fov / 2), near = .1, far = 60;
    const mid: Vec = [0, (y0 + y1) * .49, (z0 + z1) / 2];
    const z: Vec = [Math.sin(view.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(view.yaw) * Math.cos(pitch)];
    const x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    // Far enough that each corner of each panel stays inside the picture, with a small margin.
    const corners = panels.flatMap((p) => [0, p.len].flatMap((l) => [-1, 1].map((s) => sub([s * p.w / 2, p.y + p.dy * l, p.z + p.dz * l], mid))));
    const dist = Math.max(R / Math.sin(fov / 2) / Math.min(1, aspect * 1.08), ...corners.map((q) => dot(q, z) + e / .95 * Math.max(Math.abs(dot(q, y)), Math.abs(dot(q, x)) / aspect)));
    const eye = mid.map((v, i) => v + z[i] * dist) as Vec;
    const P = [[e / aspect, 0, 0, 0], [0, e, 0, 0], [0, 0, (far + near) / (near - far), 2 * far * near / (near - far)], [0, 0, -1, 0]];
    const V = [...[x, y, z].map((a) => [...a, -dot(a, eye)]), [0, 0, 0, 1]];
    const M = new Float32Array(16);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) M[c * 4 + r] = P[r].reduce((t, v, i) => t + v * V[i][c], 0);
    const [ground, back] = TABLES[this.table];
    gl.viewport(0, 0, width, height);
    gl.clearColor(back[0] ** (1 / 2.2), back[1] ** (1 / 2.2), back[2] ** (1 / 2.2), 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(at.m, false, M);
    gl.uniform2f(at.turn, Math.cos(view.yaw), Math.sin(view.yaw));
    gl.uniform3fv(at.flat3, this.flat);
    gl.uniform3fv(at.back, back);
    gl.uniform1i(at.ground, ground);
    gl.uniform1f(at.count, count);
    gl.uniform3fv(at.O, panels.flatMap((p) => [-p.w / 2, p.y - p.ny * .00175, p.z - p.nz * .00175]));
    gl.uniform3fv(at.A, panels.flatMap((p) => [p.w, 0, 0]));
    gl.uniform3fv(at.B, panels.flatMap((p) => [0, p.dy * p.len, p.dz * p.len]));
    const v = mesh(panels);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, v.length / 9);
  }
}
