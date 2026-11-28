// Original stylised anatomy. The viewer faces the patient, so the patient's left is positive X.
import {Group, Mesh, MeshLambertMaterial, SphereGeometry, LatheGeometry, Vector2, Vector3, TubeGeometry, CatmullRomCurve3} from 'three';
const skin=0xbcd2c9, joint=0x92b4ac, organ=0xcb9983;
export function buildModel(software = false){
  const root=new Group(), regions=new Map(), anchors=new Map(), parts=new Map();
  const ball=new SphereGeometry(1,16,12);
  const smallOval=software ? new SphereGeometry(1,10,8) : ball;
  function add(id,geo,color,xyz,scale){
    const mat=new MeshLambertMaterial({color});
    const mesh=new Mesh(geo,mat);
    mesh.position.set(...xyz);mesh.scale.set(...scale);
    root.add(mesh);
    mesh.userData.region=id;
    if(!regions.has(id)){mesh.name=id;regions.set(id,mesh);anchors.set(id,new Vector3(...xyz));}
    if(!parts.has(id))parts.set(id,[]);
    parts.get(id).push(mesh);
    return mesh;
  }
  const oval=(id,x,y,z,w,h,d,c)=>add(id,Math.max(w,h,d)<.075?smallOval:ball,c,[x,y,z],[w,h,d]);
  function tube(id,points,r,color){
    const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
    const mesh=add(id,new TubeGeometry(path,software ? Math.max(8,points.length*2) : 18,r,5,false),color,[0,0,0],[1,1,1]);
    if(regions.get(id)===mesh)anchors.set(id,path.getPoint(.35));
    return mesh;
  }
  // Shape the organ's own surface; leave the shared unit sphere intact.
  function sculpt(mesh, transform){
    mesh.geometry=mesh.geometry.clone();
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setXYZ(i,...transform(p.getX(i),p.getY(i),p.getZ(i)));
    mesh.geometry.computeVertexNormals();
    return mesh;
  }
  // A single contoured torso joins ribcage, waist and pelvis.
  const contour=[[.07,.85],[.205,.91],[.23,1],[.178,1.14],[.205,1.28],[.266,1.48],[.254,1.55],[.15,1.59],[.065,1.64]];
  add('skin',new LatheGeometry(contour.map(([x,y])=>new Vector2(x,y)),28),skin,[0,0,0],[1,1,.66]);
  anchors.set('skin',new Vector3(.16,1.26,.11));
  oval('whole_body',0,.98,0,.215,.14,.13,skin);anchors.set('whole_body',new Vector3(0,1.02,0));
  oval('chest',0,1.425,.07,.231,.144,.098,0xa1c1b8);
  oval('back',0,1.33,-.103,.186,.229,.055,joint);
  oval('throat',0,1.646,0,.075,.093,.074,skin);
  oval('head',0,1.828,0,.148,.194,.138,skin);
  oval('head',0,1.768,.129,.022,.035,.024,skin);
  oval('brain',0,1.895,.022,.101,.075,.082,0xc8aaa3);
  for(const s of [-1,1]){
    oval('eyes',s*.048,1.837,.123,.017,.009,.011,0x4d6f68);
    oval('head',s*.14,1.813,0,.021,.037,.023,skin);
    sculpt(oval('lungs',s*.105,1.416,.145,.07,.115,.05,0xe0aca0),
      (x,y,z)=>[x*(.88-.27*y)+s*.18*(1-y*y),y,z]).rotation.z=-s*.13;
    tube('lungs',[[0,1.55,.142],[s*.018,1.49,.162],[s*.072,1.46,.184],[s*.10,1.42,.191]],.006,0xb89180);
    oval('kidneys',s*.082,1.238,-.116,.043,.071,.032,organ).rotation.z=s*.3;
    const side=s===1?'left':'right';
    const limb=(id,x,y,z,w,h,d,c=skin,tilt=0)=>{const m=oval(id+'_'+side,s*x,y,z,w,h,d,c);m.rotation.z=s*tilt;};
    limb('shoulder',.252,1.516,0,.088,.098,.094);
    limb('arm',.303,1.359,0,.065,.177,.068,skin,.19);
    limb('arm',.354,1.077,.017,.052,.157,.059,skin,.13);
    limb('hand',.38,.894,.029,.049,.084,.038);
    limb('hip',.137,.939,.002,.108,.136,.126);
    limb('thigh',.141,.731,0,.095,.236,.108);
    limb('knee',.148,.51,.01,.077,.082,.085,joint);
    limb('calf',.149,.306,-.016,.071,.183,.084);
    limb('foot',.15,.085,.055,.075,.056,.129);
    for(const [id,color,x,z] of [['arteries',0xbf766c,-.012,.084],['veins',0x679697,.013,.077]]){
      tube(id,[[.022*s,1.49,.153],[s*.084,1.32,.139],[s*.07,1.13,.122],[s*.13,.95,.122],[s*(.14+x),.7,z],[s*(.148+x),.5,z],[s*(.15+x),.20,.05]],.0065,color);
    }
    tube('nerves',[[0,1.55,-.123],[s*.22,1.5,-.065],[s*.31,1.32,-.064],[s*.365,1.02,-.042]],.006,0xc2a76a);
  }
  anchors.set('eyes',new Vector3(0,1.837,.135));anchors.set('lungs',new Vector3(0,1.42,.175));
  sculpt(oval('heart',.036,1.422,.182,.052,.072,.038,0xbd746b),
    (x,y,z)=>[x*(.84+.42*y),y,z*(.9+.24*y)]).rotation.z=-.42;
  tube('heart',[[.02,1.466,.187],[.012,1.499,.182],[.035,1.506,.17],[.046,1.484,.168]],.012,0xaf6e60);
  oval('liver',-.091,1.271,.115,.088,.043,.045,0xa98871).rotation.z=-.18;
  sculpt(oval('stomach',.076,1.244,.135,.068,.079,.046,0xd2a975),
    (x,y,z)=>[x*(.78+.3*y)+.27*(1-y*y),y,z]).rotation.z=-.32;
  tube('stomach',[[.027,1.32,.138],[.035,1.296,.147],[.060,1.284,.144]],.012,0xd4ad83);
  tube('stomach',[[.073,1.19,.146],[.047,1.168,.14],[.013,1.183,.137],[-.012,1.163,.132]],.014,0xd2a975);
  tube('intestines',[[-.10,1.15,.122],[-.05,1.17,.136],[.088,1.15,.126],[.08,1.115,.13],[-.087,1.106,.13],[-.07,1.075,.132],[.075,1.07,.13]],.019,0xc9a388);
  oval('bladder',0,.979,.118,.06,.047,.031,0xb9ad81);
  tube('spine',[[0,1.63,-.075],[0,1.48,-.151],[0,1.30,-.166],[0,1.15,-.134],[0,.975,-.124]],.018,0xe6d9bb);
  return {root,regions,anchors,parts};
}
