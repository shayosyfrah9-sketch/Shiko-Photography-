/* ===== CINEMATIC PREVIEW LAYER (experiment, world2-dev only; not part of v153) =====
   - CIN.k: 0..1 grade strength (village entrance only)
   - atmospheric motes: warm light dust drifting in front of the village, fades with the grade
   - CIN.intro(): 0..1 eased progress of the gate -> village dolly-in (wide/high start, settles into the normal framing)
   - ?cine=0 turns the whole layer off (A/B against the same build); ?hud=1 shows fps / draw calls / triangles with a copy button */
var CIN=(function(){
  var qs=location.search, on=!/[?&]cine=0/.test(qs), hud=/[?&]hud=1/.test(qs), ph=(typeof mobile!=="undefined"&&mobile)||Math.min(innerWidth,innerHeight)<600;
  var o={on:on,k:0,t0:0,dur:4200,fix:null,dy:ph?4.2:5.6,dz:ph?13:16,ly:1.1,pts:null,tick:null,motes:0};
  var ease=function(x){ x=Math.min(1,Math.max(0,x)); var e=.5-.5*Math.cos(Math.PI*x); return e*e*(3-2*e); };
  o.upd=function(isEnt){ var now=performance.now(), dt=Math.min(.25,(now-(o._u||now))/1000); o._u=now; o.k+=((isEnt&&on?1:0)-o.k)*(1-Math.exp(-dt*3.2)); }; /* frame-rate independent smoothing */
  o.intro=function(){ if(!on) return 1; if(o.fix!=null) return o.fix; if(!o.t0) return 1; return ease((performance.now()-o.t0)/o.dur); };
  if(!on) return o;
  /* motes: soft additive points with slow drift, depth-sized like out-of-focus dust in a sun beam */
  var N=o.motes=ph?150:380, pos=new Float32Array(N*3), aS=new Float32Array(N), aP=new Float32Array(N), s=7;
  var r=function(){ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
  for(var i=0;i<N;i++){ pos[i*3]=(r()-.5)*34; pos[i*3+1]=FLOOR+.4+r()*9.6; pos[i*3+2]=VR-6+r()*24; aS[i]=.35+Math.pow(r(),3)*1.5; aP[i]=r(); }
  var geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.BufferAttribute(pos,3)); geo.setAttribute("aS",new THREE.BufferAttribute(aS,1)); geo.setAttribute("aP",new THREE.BufferAttribute(aP,1));
  var mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uPR:{value:1},uK:{value:0},uRoom:{value:0},uCol:{value:new THREE.Color(1,.84,.6)}},
    vertexShader:"attribute float aS; attribute float aP; uniform float uT,uPR,uK,uRoom; varying float vA; void main(){ vec3 p=position-uRoom*vec3(0.,0.,25.); p.x+=sin(uT*.11+aP*6.28)*1.7+sin(uT*.23+aP*17.)*.5; p.y+=sin(uT*.17+aP*9.)*.8; p.z+=cos(uT*.09+aP*5.)*1.5; vec4 mv=modelViewMatrix*vec4(p,1.); float dist=-mv.z; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aS*uPR*230./max(dist,.5),1.6*uPR,26.*uPR); float tw=.45+.55*sin(uT*(.35+aP*.6)+aP*40.); vA=tw*uK*smoothstep(2.,7.,dist)*(1.-smoothstep(34.,56.,dist)); }",
    fragmentShader:"uniform vec3 uCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; float a=smoothstep(.5,.05,d); gl_FragColor=vec4(uCol,a*a*vA*.55); }"});
  var pts=o.pts=new THREE.Points(geo,mat); pts.frustumCulled=false; pts.renderOrder=20; pts.visible=false; scene.add(pts);
  /* optional measurement overlay */
  var H=null, ft=[], last=0, shown=0;
  if(hud){ H=document.createElement("div"); H.style.cssText="position:fixed;left:8px;bottom:8px;z-index:99999;font:11px/1.4 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.62);padding:6px 8px;border-radius:6px;direction:ltr;pointer-events:auto"; var b=document.createElement("button"); b.textContent="copy"; b.style.cssText="margin-left:8px;font:inherit;padding:1px 6px"; b.onclick=function(){ var t=JSON.stringify(o.report(),null,1); try{ navigator.clipboard.writeText(t); b.textContent="copied"; }catch(e){ prompt("copy",t); } setTimeout(function(){ b.textContent="copy"; },1500); }; H.appendChild(document.createElement("span")); H.appendChild(b); document.body.appendChild(H); renderer.info.autoReset=false; }
  o.report=function(){ var a=ft.slice(-240), m=a.reduce(function(x,y){ return x+y; },0)/Math.max(1,a.length), so=a.slice().sort(function(x,y){ return x-y; }), p99=so[Math.min(so.length-1,Math.floor(so.length*.99))]||0, i=renderer.info;
    return {tool:"cinematic preview hud",cine:on,view:view,fps:+(1000/m).toFixed(1),fps1pctLow:+(1000/Math.max(p99,1)).toFixed(1),frameMs:+m.toFixed(1),drawCalls:i.render.calls,triangles:i.render.triangles,motes:N,dpr:renderer.getPixelRatio(),viewport:innerWidth+"x"+innerHeight,ua:navigator.userAgent,t:new Date().toISOString()}; };
  o.tick=function(t){ var now=performance.now(); if(last) ft.push(now-last); if(ft.length>600) ft.shift(); last=now;
    var vis=view==="entrance"&&!gateOn&&on, rm=view==="room"&&on&&roomSel&&roomSel.stad==="bg"&&!galMode; pts.visible=vis||rm||mat.uniforms.uK.value>.01; var tk=vis?Math.min(1,o.k)*(.35+.65*o.intro()):rm?.42:0; var rt=rm?1:0; mat.uniforms.uRoom.value+=(rt-mat.uniforms.uRoom.value)*(1-Math.exp(-Math.min(.25,(now-(o._r||now))/1000)*6)); o._r=now; if(mat.uniforms.uRoom.value>.5){ pts.position.copy(camera.position); pts.quaternion.copy(camera.quaternion); } else { pts.position.set(0,0,0); pts.quaternion.identity(); } mat.uniforms.uK.value+=(tk-mat.uniforms.uK.value)*(1-Math.exp(-Math.min(.25,(now-(o._m||now))/1000)*2.4)); o._m=now; mat.uniforms.uT.value=t||now/1000; mat.uniforms.uPR.value=renderer.getPixelRatio();
    if(H){ if(now-shown>500){ shown=now; var r=o.report(); H.firstChild.textContent=r.fps+" fps | 1% "+r.fps1pctLow+" | "+r.drawCalls+" calls | "+Math.round(r.triangles/1000)+"K tris | "+r.view; } renderer.info.reset(); } };
  window.__cine=o;
  return o;
})();
