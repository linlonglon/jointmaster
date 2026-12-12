/* 巻くシーンの3Dの手（WebXR generic-hand, MIT / three.js, MIT）
   手は紙の両端を持ち、ジャイロの傾きに合わせて紙ごと傾く。親指は巻く動きに合わせて曲がる。 */
import * as THREE from 'three';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
const FINGERS={thumb:['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],
 index:['index-finger-metacarpal','index-finger-phalanx-proximal','index-finger-phalanx-intermediate','index-finger-phalanx-distal','index-finger-tip'],
 middle:['middle-finger-metacarpal','middle-finger-phalanx-proximal','middle-finger-phalanx-intermediate','middle-finger-phalanx-distal','middle-finger-tip'],
 ring:['ring-finger-metacarpal','ring-finger-phalanx-proximal','ring-finger-phalanx-intermediate','ring-finger-phalanx-distal','ring-finger-tip'],
 pinky:['pinky-finger-metacarpal','pinky-finger-phalanx-proximal','pinky-finger-phalanx-intermediate','pinky-finger-phalanx-distal','pinky-finger-tip']};
const H3={ready:false,shown:false};
let renderer,scene,camera,hands={};
let SKIN;
function setupHand(gltf,side){
 if(!SKIN)SKIN=new THREE.MeshPhysicalMaterial({color:0xd8a283,roughness:.55,metalness:0,sheen:.6,sheenColor:new THREE.Color(0xffc0a0),sheenRoughness:.6,clearcoat:.08,clearcoatRoughness:.6,side:THREE.DoubleSide});
 const root=gltf.scene;const bones={};
 root.traverse(o=>{if(o.isBone||FINGERS.thumb.includes(o.name)||o.name==='wrist'||/finger/.test(o.name))bones[o.name]=o;
  if(o.isMesh||o.isSkinnedMesh){o.material=SKIN;o.frustumCulled=false;}});
 const rest={};for(const k in bones)rest[k]={p:bones[k].position.clone(),q:bones[k].quaternion.clone()};
 // 手首から先の腕（画面外まで伸ばして、手首の切り口を見せない）
 const w=rest['wrist'].p;const arm=new THREE.Mesh(new THREE.CylinderGeometry(.026,.034,.42,24,1,true),SKIN);
 arm.scale.set(1.1,1,.75);arm.position.set(w.x,w.y+.19,w.z);root.add(arm);
 const g=new THREE.Group();g.add(root);scene.add(g);
 return{g,root,bones,rest,side};
}
// 指を曲げる：根元から順に、関節ごとに「横軸」まわりに回す（骨が親子になっていないので位置も手で回す）
function curlFinger(h,name,angles,axisSign=1,spread=0){
 const ch=FINGERS[name],B=h.bones,Rr=h.rest;if(!B[ch[0]])return;
 const P=ch.map(n=>Rr[n].p.clone()),Q=ch.map(n=>Rr[n].q.clone());
 // 横軸 = 人差し指の付け根→小指の付け根
 const lat=Rr['pinky-finger-phalanx-proximal'].p.clone().sub(Rr['index-finger-phalanx-proximal'].p).normalize();
 const start=name==='thumb'?0:1;
 // 手のひら側へ曲げる軸＝-横軸（左右の手で横軸自体が反転しているので、そのままでOK）
 const sideF=h.side==='left'?-1:1;
 let axis=lat.clone().multiplyScalar(-sideF);
 if(name==='thumb'){const d=P[3].clone().sub(P[0]).normalize();const palmN=new THREE.Vector3().crossVectors(lat,Rr['middle-finger-tip'].p.clone().sub(Rr['middle-finger-phalanx-proximal'].p).normalize()).normalize();axis=new THREE.Vector3().crossVectors(d,palmN).normalize().multiplyScalar(-sideF);}
 axis.multiplyScalar(axisSign);
 if(spread){const sq=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(lat,P[ch.length-1].clone().sub(P[start]).normalize()).normalize(),spread);for(let k=start+1;k<ch.length;k++){P[k].sub(P[start]).applyQuaternion(sq).add(P[start]);Q[k].premultiply(sq);}}
 for(let j=start;j<ch.length-1&&j-start<angles.length;j++){const a=angles[j-start];if(!a)continue;const rq=new THREE.Quaternion().setFromAxisAngle(axis,a);
  for(let k=j+1;k<ch.length;k++){P[k].sub(P[j]).applyQuaternion(rq).add(P[j]);Q[k].premultiply(rq);}}
 ch.forEach((n,i)=>{B[n].position.copy(P[i]);B[n].quaternion.copy(Q[i]);});
}
H3.pose=function(h,o){for(const k in h.rest){h.bones[k].position.copy(h.rest[k].p);h.bones[k].quaternion.copy(h.rest[k].q);}
 const c=o.c||{};curlFinger(h,'index',c.index||[.5,.5,.3]);curlFinger(h,'middle',c.middle||[.7,.7,.4]);curlFinger(h,'ring',c.ring||[1.1,1,.6]);curlFinger(h,'pinky',c.pinky||[1.2,1.1,.7]);curlFinger(h,'thumb',c.thumb||[.2,.3,.3],o.ts||1);};
H3.init=async function(base=''){
 const cv=document.createElement('canvas');cv.id='c3';cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none;z-index:1';
 const c0=document.getElementById('c');c0.after(cv);
 renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene=new THREE.Scene();camera=new THREE.OrthographicCamera(0,1,0,-1,-2000,2000);camera.position.z=1000;
 scene.add(new THREE.HemisphereLight(0xfff1e0,0x3a2a1e,1.4));const d1=new THREE.DirectionalLight(0xffe2c4,2.2);d1.position.set(-300,500,800);scene.add(d1);const d2=new THREE.DirectionalLight(0x9fb8ff,.6);d2.position.set(400,-200,300);scene.add(d2);
 const ld=new GLTFLoader();let L,Rg;
 try{[L,Rg]=await Promise.all([ld.loadAsync(base+'assets/hands/left.glb'),ld.loadAsync(base+'assets/hands/right.glb')]);}
 catch(e){const m=await import('./assets/hands/hands_glb.js');const buf=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;[L,Rg]=await Promise.all([ld.parseAsync(buf(m.LEFT),''),ld.parseAsync(buf(m.RIGHT),'')]);}
 hands.l=setupHand(L,'left');hands.r=setupHand(Rg,'right');H3.hands=hands;H3.THREE=THREE;H3.ready=true;return H3;};
H3.hide=function(){if(!H3.ready||!H3.shown)return;renderer.domElement.style.display='none';H3.shown=false;};
/* st: {W,H,lx,ly,rx,ry, size, pitch(rad), roll(rad), tl,tr (0..1 親指の動き), pose:{...}} */
H3.draw=function(st){if(!H3.ready)return;const cv=renderer.domElement;if(!H3.shown){cv.style.display='block';H3.shown=true;}
 const {W,H}=st;renderer.setSize(W,H,false);camera.left=0;camera.right=W;camera.top=0;camera.bottom=-H;camera.updateProjectionMatrix();
 for(const s of ['l','r']){const h=hands[s],sg=s==='l'?-1:1;const t=s==='l'?st.tl:st.tr;
  H3.pose(h,{c:st.pose?.c||{index:[.35,.45,.35],middle:[.45,.5,.35],ring:[1.3,1.2,.8],pinky:[1.4,1.3,.9],thumb:[.35+t*.45,.3+t*.4,.25+t*.3]},ts:st.pose?.ts||1});
  const g=h.g;g.position.set(s==='l'?st.lx:st.rx,-(s==='l'?st.ly:st.ry),0);g.scale.setScalar(st.size);
  const e=st.pose?.base||[0,0,0];
  g.rotation.set(0,0,0);g.quaternion.setFromEuler(new THREE.Euler(e[0],e[1]*sg,e[2]*sg,'XYZ'));
  const tq=new THREE.Quaternion().setFromEuler(new THREE.Euler(st.pitch||0,0,-(st.roll||0),'XYZ'));g.quaternion.premultiply(tq);
  const off=st.pose?.off||[0,0,0];h.root.position.set(-off[0]*sg,off[1],off[2]);}
 renderer.render(scene,camera);};
window.H3=H3;
export default H3;
