// Builds ./cinematic.html (repo root, branch world2-dev only) from the v153 baseline index.html by applying small, asserted text patches.
// The baseline file is never modified. Usage: node studio/village/cinematic/build.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sha = crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${Buffer.byteLength(src)}\0`), Buffer.from(src)])).digest('hex');
if (sha !== '668e7c6a1c2e19876b619e461bdca635cdd75b3a') throw new Error('index.html is not the v153 baseline (git blob ' + sha + ')');
let s = src;
const once = (a, b, label) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`patch "${label}": anchor found ${n} times`); s = s.replace(a, () => b); };

/* 1. colour grade inside the EXISTING final pass (no extra render pass): filmic contrast, split toning, mid saturation, edge chromatic aberration, deeper vignette */
once('uniforms:{tDiffuse:{value:null},uTime:{value:0},uVig:{value:.38},uGrain:{value:.028}},', 'uniforms:{tDiffuse:{value:null},uTime:{value:0},uVig:{value:.38},uGrain:{value:.028},uCine:{value:0}},', 'grade uniforms');
once('uniform sampler2D tDiffuse; uniform float uTime,uVig,uGrain; varying vec2 vUv; float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec4 c=LinearTosRGB(texture2D(tDiffuse,vUv)); float d=distance(vUv,vec2(.5,.52)); c.rgb*=mix(1.0,smoothstep(.95,.32,d),uVig); c.rgb+=(rnd(vUv*vec2(1731.,977.)+fract(uTime))-.5)*uGrain; gl_FragColor=c; }',
  'uniform sampler2D tDiffuse; uniform float uTime,uVig,uGrain,uCine; varying vec2 vUv; float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec2 q=vUv-.5; vec2 ca=q*dot(q,q)*.014*uCine; vec4 c=LinearTosRGB(texture2D(tDiffuse,vUv)); if(uCine>.001){ c.r=LinearTosRGB(texture2D(tDiffuse,vUv+ca)).r; c.b=LinearTosRGB(texture2D(tDiffuse,vUv-ca)).b; } vec3 g=c.rgb; float l=dot(g,vec3(.2126,.7152,.0722)); g=mix(g,g*g*(3.-2.*g),.55*uCine); g*=mix(vec3(1.),mix(vec3(.92,.98,1.06),vec3(1.08,1.01,.88),smoothstep(.22,.8,l)),.65*uCine); float l2=dot(g,vec3(.2126,.7152,.0722)); g=mix(vec3(l2),g,1.+.2*uCine); c.rgb=max(g-.015*uCine,0.); float d=distance(vUv,vec2(.5,.52)); c.rgb*=mix(1.0,smoothstep(.95,.32,d),uVig+.2*uCine); c.rgb+=(rnd(vUv*vec2(1731.,977.)+fract(uTime))-.5)*uGrain; gl_FragColor=c; }', 'grade shader');

/* 2. per-frame hooks in draw(): grade strength + bloom only in the village entrance (room/photo views untouched), particles + HUD tick */
once('bloom.strength+=((room?0:view==="entrance"?.3:.6)-bloom.strength)*.12;', 'CIN.upd(view==="entrance"); finalP.uniforms.uCine.value=CIN.k; bloom.strength+=((room?0:view==="entrance"?.3+.18*CIN.k:.6)-bloom.strength)*.12;', 'draw grade/bloom');
once('else renderer.render(scene,camera); FRN++; }', 'else renderer.render(scene,camera); if(CIN.tick) CIN.tick(t); FRN++; }', 'draw tick');

/* 3. guided camera: after the gate opens, a slow dolly-in from a wide, high framing that settles into the normal composition */
once('function enterGate(){ if(!gateOn) return; gateOn=false;', 'function enterGate(){ if(!gateOn) return; gateOn=false; CIN.t0=performance.now()+250;', 'enterGate hook');
once('camera.position.set((cmx*.9+idle*.5)*(1-f), FLOOR+3.2+cmy*.4-(2.0*f)+dl*.32, cz+(VR+2.4-cz)*f+dl*1.1);\n    camera.lookAt(cmx*.5*(1-f), ly+(FLOOR+1.2-ly)*f, VR-6+(6*f));',
  'var ci=CIN.intro(), ci1=(1-ci)*(1-f); camera.position.set((cmx*.9+idle*.5)*(1-f), FLOOR+3.2+cmy*.4-(2.0*f)+dl*.32+CIN.dy*ci1, cz+(VR+2.4-cz)*f+dl*1.1+CIN.dz*ci1);\n    camera.lookAt(cmx*.5*(1-f), ly+(FLOOR+1.2-ly)*f+CIN.ly*ci1, VR-6+(6*f));', 'camera intro');

/* 4. the cinematic layer itself (atmospheric motes, intro curve, optional ?hud=1 measurement overlay) */
const layer = fs.readFileSync(path.join(root, 'studio/village/cinematic/layer.js'), 'utf8');
once('var VEXP=1.25;', 'var VEXP=1.25;\n' + layer, 'cinematic layer');

/* 5. restrained typography for the village entrance only (CSS) */
const css = fs.readFileSync(path.join(root, 'studio/village/cinematic/cinematic.css'), 'utf8');
once('</head>', '<style id="cine-css">\n' + css + '\n</style>\n</head>', 'css');
once('<head>', '<head>\n<meta name="robots" content="noindex,nofollow">', 'noindex');

fs.writeFileSync(path.join(root, 'cinematic.html'), s);
console.log('cinematic.html written:', Buffer.byteLength(s), 'bytes (baseline', Buffer.byteLength(src) + ')');
