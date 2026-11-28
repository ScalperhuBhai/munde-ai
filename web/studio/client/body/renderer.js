import {Box3,WebGLRenderer,WebGLRenderTarget,ShaderMaterial,UniformsUtils,Scene,PerspectiveCamera,Vector3,Points,PointsMaterial,BufferGeometry,Float32BufferAttribute,Raycaster,Vector2} from 'three';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {batchSurface} from './surface';
import {buildModel} from './model';
import {labelRegion} from '../../src/lib/body-labels';

export const effects={
  highlight:['#86bcb0','glow'],pain:['#d97561','pulse'],pressure:['#be6f68','flow'],flow:['#56a99c','flow'],slow_flow:['#88a9a3','slow'],blockage:['#d5806c','block'],
  inflammation:['#e19271','wash'],swelling:['#d09f83','swell'],cramp:['#cf8469','pulse'],spasm:['#d5a76a','pulse'],
  nerve:['#e4ba76','zigzag'],fever:['#de956b','heat'],sugar:['#cdab66','flow'],dehydration:['#79b3c2','drop'],
  stress:['#ae96b7','wave'],infection:['#99ab78','bubbles'],fast_heartbeat:['#cf796a','pulse'],breathing:['#82b4ab','breath'],breath:['#82b4ab','breath'],acid:['#d6aa67','bubbles'],sleep:['#949cbb','wave']
};
// Directional FXAA for software WebGL. Flat pixels exit after five samples.
// Edge pixels use the same bilinear sampling for silhouette alpha as for colour.
const fastFxaa = `
uniform sampler2D tDiffuse;
uniform vec2 resolution;
varying vec2 vUv;
float luma(vec4 c) { return dot(c.rgb, vec3(.299,.587,.114)) + .25*c.a; }
void main() {
  vec2 h = resolution*.5;
  vec4 c = texture2D(tDiffuse,vUv);
  float nw=luma(texture2D(tDiffuse,vUv+vec2(-h.x,h.y)));
  float ne=luma(texture2D(tDiffuse,vUv+h));
  float sw=luma(texture2D(tDiffuse,vUv-h));
  float se=luma(texture2D(tDiffuse,vUv+vec2(h.x,-h.y)));
  float mid=luma(c);
  float low=min(mid,min(min(nw,ne),min(sw,se)));
  float high=max(mid,max(max(nw,ne),max(sw,se)));
  if(high-low>max(.025,high*.08)){
    vec2 dir=vec2((sw+se)-(nw+ne),(nw+sw)-(ne+se));
    float reduce=max((nw+ne+sw+se)/32.,.008);
    dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),-6.,6.)*resolution;
    vec4 inner=.5*(texture2D(tDiffuse,vUv-dir/6.)+texture2D(tDiffuse,vUv+dir/6.));
    vec4 outer=.5*inner+.25*(texture2D(tDiffuse,vUv-dir*.5)+texture2D(tDiffuse,vUv+dir*.5));
    float value=luma(outer);
    c=(value<low||value>high)?inner:outer;
  }
  gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb*=gl_FragColor.a;
}`;
export function mountBody(host, onSlow, tap) {
  const started=performance.now();
  const canvas=document.createElement('canvas');
  const lowMemory=navigator.deviceMemory && navigator.deviceMemory<=4;
  const lowCpu=navigator.hardwareConcurrency && navigator.hardwareConcurrency<4;
  const antialias=devicePixelRatio<=2 && !lowMemory && !lowCpu;
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'});
  if(!gl){host.dataset.fallback='webgl';return null;}
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:false});
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const bufferSize=new Vector2();
  const target=antialias ? new WebGLRenderTarget(1,1) : null;
  const smoothing=target ? new ShaderMaterial({...FXAAShader,uniforms:UniformsUtils.clone(FXAAShader.uniforms),
    fragmentShader:software ? fastFxaa : FXAAShader.fragmentShader.replace('gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',
      `vec4 sampleColor = ApplyFXAA(tDiffuse, resolution.xy, vUv);
       gl_FragColor = vec4(sampleColor.rgb / max(sampleColor.a,0.001), sampleColor.a);
       #include <colorspace_fragment>
       gl_FragColor.rgb *= gl_FragColor.a;`),depthTest:false,depthWrite:false}) : null;
  const quad=smoothing ? new FullScreenQuad(smoothing) : null;
  if(smoothing)smoothing.uniforms.tDiffuse.value=target.texture;
  host.dataset.antialias=quad?'fxaa':'off';
  const model=buildModel(software),scene=new Scene(),camera=new PerspectiveCamera(32,1,.03,20);
  scene.add(model.root);
  const {uniforms,regionIndex}=batchSurface(model);
  const points=new Float32Array(10*3),geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(points,3));
  const material=new PointsMaterial({size:.018,color:0xc98b70,transparent:true,opacity:.78,depthTest:false});
  const particles=new Points(geo,material);particles.frustumCulled=false;particles.renderOrder=3;model.root.add(particles);
  const extents=new Map();
  for(const [key,meshes] of model.parts){
    const bounds=new Box3();
    for(const m of meshes){
      m.geometry.computeBoundingBox();
      bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix));
    }
    extents.set(key,bounds.getSize(new Vector3()).multiplyScalar(.5));
  }
  const aim=new Vector3(0,1,0),dest=aim.clone(),eye=new Vector3(),point=new Vector3();
  let frozen=false;
  let angle=.08,goalAngle=.08,dist=3.95,goalDist=3.95,region='whole_body',effect='highlight',active=false,frame,prev=0,dead=false,zoom='wide';
  const caption=document.createElement('span');caption.className='organ-label';caption.hidden=true;
  host.append(canvas,caption);
  let hostWidth=0,hostHeight=0,captionWidth=0,captionHeight=0;
  let rasterLimit=software ? 340 : 800;
  let frameMs=16.7, lastResize=0;
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    hostWidth=w;hostHeight=h;
    const ratio=Math.min(devicePixelRatio||1,1.4,rasterLimit/Math.max(w,h));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(target){
      renderer.getDrawingBufferSize(bufferSize);target.setSize(bufferSize.x,bufferSize.y);
      smoothing.uniforms.resolution.value.set(1/bufferSize.x,1/bufferSize.y);
    }
    if(frozen){draw();positionLabel();}
  }
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  function partFocus(body,lang){
    if(!body||!model.regions.has(body.region))return;
    const next=body.region;
    region=next;effect=effects[body.effect]?body.effect:'highlight';zoom=body.camera;
    active=true;const anchor=model.anchors.get(region);
    const wide=zoom==='wide'||['whole_body','skin','arteries','veins','nerves'].includes(region);
    dest.copy(wide?new Vector3(0,1,0):anchor);
    goalAngle=zoom==='rotate'||['back','spine','kidneys'].includes(region)?Math.PI-.15:.13;
    const portrait=['head','brain','eyes'].includes(region);
    if(portrait)dest.y-=.105;
    goalDist=wide?3.95:portrait?1.85:1.38;
    const color=effects[effect][0];material.color.set(color);
    uniforms.activeId.value=regionIndex.get(region);uniforms.tint.value.set(color);
    frozen=false;
    caption.hidden=false;caption.textContent=labelRegion(region,lang);
    captionWidth=caption.offsetWidth;captionHeight=caption.offsetHeight;
    host.dataset.region=region;host.dataset.effect=effect;
  }
  function localProjection(id){
    const anchor=model.anchors.get(id);if(!anchor)return null;
    point.copy(anchor);model.root.localToWorld(point);point.project(camera);
    const extent=extents.get(id),depth=Math.max(.3,eye.distanceTo(anchor));
    const scale=hostHeight/(2*Math.tan(camera.fov*Math.PI/360)*depth);
    return {x:(point.x+1)*hostWidth/2,y:(1-point.y)*hostHeight/2,
            rx:Math.max(3,(extent?.x||.04)*scale),ry:Math.max(3,(extent?.y||.04)*scale)};
  }
  function project(id){
    const p=localProjection(id);if(!p)return null;
    const r=canvas.getBoundingClientRect();return {...p,x:p.x+r.left,y:p.y+r.top};
  }
  function draw(){
    if(target)renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    if(quad){renderer.setRenderTarget(null);quad.render(renderer);}
  }
  function positionLabel(){
    if(!active)return;
    const p=localProjection(region);
    const x=Math.max(5,Math.min(hostWidth-captionWidth-5,p.x+p.rx+7));
    const y=Math.max(5,Math.min(hostHeight-captionHeight-5,p.y-captionHeight/2));
    const transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
    if(caption.style.transform!==transform)caption.style.transform=transform;
  }
  function tick(now){
    if(dead)return;
    if(frozen){prev=now;frame=requestAnimationFrame(tick);return;}
    const dt=prev?Math.min(.1,(now-prev)/1000):.016;prev=now;
    if(software && dt>0){
      frameMs=.9*frameMs+.1*dt*1000;
      if(now-lastResize>350 && frameMs>22 && rasterLimit>210){
        rasterLimit=Math.max(210,Math.round(rasterLimit*.82));
        resize();lastResize=now;
      }else if(now-lastResize>4000 && frameMs<17.4 && rasterLimit<340){
        rasterLimit=Math.min(340,rasterLimit+24);
        resize();lastResize=now;
      }
    }
    const blend=1-Math.exp(-dt*10);
    aim.lerp(dest,blend);angle+=(goalAngle-angle)*blend;dist+=(goalDist-dist)*blend;
    eye.set(aim.x+Math.sin(angle)*dist,aim.y+.045,aim.z+Math.cos(angle)*dist);
    camera.position.copy(eye);camera.lookAt(aim);
    const time=now/1000,phase=(Math.sin(time*(effect==='fast_heartbeat'?8:4))+1)/2;
    model.root.scale.y=1+Math.sin(time*1.7)*.003;
    const kind=effects[effect][1],base=model.anchors.get(region);
    particles.visible=active && !['glow','wash','swell','pulse','breath'].includes(kind);
    if(active){
      const grow=kind==='swell'?.10:kind==='breath'?.08:kind==='pulse'?.045:0;
      uniforms.grow.value=grow*phase;
      uniforms.glow.value=kind==='wash'?.68:kind==='pulse'?.22+.52*phase:.32+.24*phase;
    }
    if(particles.visible){
      const a=geo.attributes.position;
      for(let i=0;i<a.count;i++){
        const t=(time*(kind==='slow'?.25:.75)+i/a.count)%1;
        let x=base.x+(i%3-1)*.032,y=base.y+(t-.5)*.22,z=base.z+.07;
        if(['flow','slow','block'].includes(kind)){x+=Math.sin(t*4)*.045;y=base.y-(kind==='block'?Math.min(t,.54):t)*.27;}
        if(kind==='zigzag'){x+=Math.abs((t*6)%2-1)*.064;}
        if(kind==='drop')y=base.y-t*.21;
        if(['heat','wave','bubbles'].includes(kind))x+=Math.sin(t*6+i)*.045;
        a.setXYZ(i,x,y,z);
      }
      a.needsUpdate=true;
    }
    draw();
    positionLabel();
    frame=requestAnimationFrame(tick);
  }
  const ray=new Raycaster(),pointer=new Vector2();ray.layers.set(1);
  canvas.onclick=e=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(model.root.children,false).find(h=>h.object.userData.region);if(hit)tap(hit.object.userData.region);};
  function dispose(){
    if(dead)return;dead=true;cancelAnimationFrame(frame);observer.disconnect();canvas.onclick=null;
    canvas.removeEventListener('webglcontextlost',lost);
    const geometries=new Set();model.root.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);obj.material?.dispose();});
    target?.dispose();quad?.dispose();smoothing?.dispose();
    geometries.forEach(g=>g.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();caption.remove();delete host.projectRegion;
  }
  function lost(e){e.preventDefault();dispose();onSlow();}
  canvas.addEventListener('webglcontextlost',lost);
  host.projectRegion=project;
  // Shader compilation is a one-time startup cost. Time the first actual draw
  // separately so a busy compiler does not disqualify a fast renderer.
  renderer.compile(scene,camera);
  const firstDraw=performance.now();
  tick(firstDraw);
  const drawMs=performance.now()-firstDraw;
  host.dataset.firstFrameMs=String(Math.round(drawMs));
  if(drawMs>300 || performance.now()-started>4200){host.dataset.fallback='slow-frame';dispose();return null;}
  return {apply:partFocus,freeze:value=>{frozen=value;},dispose,regions:model.regions,project};
}
