// Draw the named anatomy meshes in a single pass. Keep the original meshes for picking and projection.
import {BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,Vector3,Matrix3,Color} from 'three';

export function batchSurface(model){
  const pos=[], normals=[], colors=[], ids=[],centres=[],indices=[];
  const regionIndex=new Map([...model.regions.keys()].map((id,i)=>[id,i]));
  const vertex=new Vector3(),normal=new Vector3(),normalMatrix=new Matrix3();
  for(const part of model.root.children){
    part.updateMatrix();normalMatrix.getNormalMatrix(part.matrix);
    const geometry=part.geometry,p=geometry.attributes.position,n=geometry.attributes.normal,base=pos.length/3;
    const col=part.material.color, id=regionIndex.get(part.userData.region);
    const center=model.anchors.get(part.userData.region);
    for(let i=0;i<p.count;i++){
      vertex.fromBufferAttribute(p,i).applyMatrix4(part.matrix);normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
      pos.push(vertex.x,vertex.y,vertex.z);normals.push(normal.x,normal.y,normal.z);
      colors.push(col.r,col.g,col.b);ids.push(id);centres.push(center.x,center.y,center.z);
    }
    if(geometry.index){for(const i of geometry.index.array)indices.push(base+i);}
    else for(let i=0;i<p.count;i++)indices.push(base+i);
    part.layers.set(1);
  }
  const geo=new BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['normal',normals,3],['color',colors,3],['regionId',ids,1],['centre',centres,3]])
    geo.setAttribute(name,new Float32BufferAttribute(data,size));
  geo.setIndex(indices);geo.computeBoundingSphere();
  const uniforms={activeId:{value:-1},grow:{value:0},glow:{value:0},tint:{value:new Color()}};
  const mat=new ShaderMaterial({uniforms,vertexColors:true,
    vertexShader:`attribute float regionId;attribute vec3 centre;uniform float activeId,grow,glow;uniform vec3 tint;
    varying vec3 lit;varying float opening;void main(){
      float brain=1.-step(.2,abs(activeId-${regionIndex.get('brain')}.));
      opening=brain*(1.-step(.2,abs(regionId-${regionIndex.get('head')}.)))*step(1.86,position.y)*step(.0,position.z);
      if(regionId==${regionIndex.get('brain')}. && brain<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      float hit=1.-step(.2,abs(regionId-activeId));
      vec3 p=position+(position-centre)*grow*hit;
      vec3 n=normalize(normalMatrix*normal);
      float light=.78+.31*dot(n,normalize(vec3(-.5,.8,1.)))+.08*pow(1.-abs(n.z),2.);
      lit=mix(color*light,tint,hit*glow);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:`varying vec3 lit;varying float opening;void main(){if(opening>.5)discard;gl_FragColor=vec4(lit,1.);
    #include <colorspace_fragment>
    }`});
  const mesh=new Mesh(geo,mat);model.root.add(mesh);
  return {uniforms,regionIndex};
}
