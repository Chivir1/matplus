import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { cleanGraphExpression, compileExpression, realNumber } from '../lib/math.js';

function disposeObject(root) {
  root.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material){(Array.isArray(obj.material)?obj.material:[obj.material]).forEach(m=>m.dispose());}});
}
function surfaceMesh(expression) {
  const fn=compileExpression(cleanGraphExpression(expression,3),{variables:['x','y'],angleMode:'RAD'});
  const n=48, domain=5, limit=6;
  const positions=[], colors=[], valid=[], indices=[];
  const low=new THREE.Color('#821a34'), high=new THREE.Color('#f2a3ab'), color=new THREE.Color();
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=-domain+(2*domain*i/n),y=-domain+(2*domain*j/n);let z;
    try{z=realNumber(fn({x,y}));}catch{z=NaN;}
    const good=Number.isFinite(z)&&Math.abs(z)<=limit;
    valid.push(good); positions.push(x,good?z:0,y);
    color.copy(low).lerp(high,Math.max(0,Math.min(1,(z+2.8)/5.6)) || 0);colors.push(color.r,color.g,color.b);
  }
  if (!valid.some(Boolean)) throw new Error('No real values between −6 and 6 were found in the sampled domain.');
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
    if(valid[a]&&valid[b]&&valid[c])indices.push(a,c,b);
    if(valid[b]&&valid[c]&&valid[d])indices.push(b,c,d);
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geom.setIndex(indices);geom.computeVertexNormals();
  const group=new THREE.Group();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:0.65,metalness:0.02,transparent:true,opacity:0.94});
  group.add(new THREE.Mesh(geom,material));
  const wire=new THREE.LineSegments(new THREE.WireframeGeometry(geom),new THREE.LineBasicMaterial({color:'#ffd7dc',transparent:true,opacity:0.16}));group.add(wire);
  return group;
}
function shapeMesh(shape,dim) {
  let geom;
  const r=Number(dim.r)||1,w=Number(dim.w)||1,h=Number(dim.h)||1,d=Number(dim.d)||1;
  if(shape==='sphere'){const s=4/(2*r);geom=new THREE.SphereGeometry(r*s,32,20);}
  else if(shape==='cuboid'){const s=4/Math.max(w,h,d);geom=new THREE.BoxGeometry(w*s,h*s,d*s);}
  else if(shape==='cylinder'){const s=4/Math.max(2*r,h);geom=new THREE.CylinderGeometry(r*s,r*s,h*s,40,1);}
  else {const s=4/Math.max(2*r,h);geom=new THREE.ConeGeometry(r*s,h*s,40,1);}
  const group=new THREE.Group();
  const mesh=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({color:'#b7465c',roughness:.6,metalness:.02,transparent:true,opacity:.88}));
  group.add(mesh);
  const lineGeo=shape==='cuboid'?new THREE.EdgesGeometry(geom):new THREE.WireframeGeometry(geom);
  group.add(new THREE.LineSegments(lineGeo,new THREE.LineBasicMaterial({color:'#ffd4db',transparent:true,opacity:shape==='cuboid'?.6:.2})));
  return group;
}

export default function ThreeScene({mode='surface',expression='sin(x)*cos(y)',shape='sphere',dimensions={},large=false}){
  const containerRef=useRef(null);const sceneRef=useRef(null);const [error,setError]=useState('');
  const [settledExpression,setSettledExpression]=useState(expression);
  const dimensionKey=JSON.stringify(dimensions);
  useEffect(()=>{const timer=setTimeout(()=>setSettledExpression(expression),220);return()=>clearTimeout(timer)},[expression]);

  // Keep a single WebGL context while a user edits; replace only the geometry.
  useEffect(()=>{
    const el=containerRef.current;if(!el)return;
    let renderer,controls,observer,scene,render;
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor('#050304',1);renderer.outputColorSpace=THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(38,1,0.1,100);
      if(mode==='surface')camera.position.set(10,8,11);else camera.position.set(7,5.5,7);
      controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=mode==='surface';controls.minDistance=3;controls.maxDistance=35;controls.target.set(0,0,0);
      scene.add(new THREE.HemisphereLight('#fff0f1','#251115',1.8));
      const light=new THREE.DirectionalLight('#fff2ef',1.8);light.position.set(6,10,8);scene.add(light);
      const grid=new THREE.GridHelper(mode==='surface'?12:10,mode==='surface'?12:10,'#72505a','#382028');
      grid.position.y=mode==='surface'?-0.01:-2.3;scene.add(grid);
      if(mode==='surface'){
        const axes=new THREE.AxesHelper(5.5);const colors=axes.geometry.getAttribute('color');['#e36f80','#ccb4aa','#bfa5ae'].forEach((hex,i)=>{const c=new THREE.Color(hex);colors.setXYZ(i*2,c.r,c.g,c.b);colors.setXYZ(i*2+1,c.r,c.g,c.b)});axes.material.transparent=true;axes.material.opacity=.65;scene.add(axes);
      }
      render=()=>renderer.render(scene,camera);
      controls.addEventListener('change',render);
      const resize=()=>{const w=Math.max(el.clientWidth,1),h=Math.max(el.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();};
      observer=new ResizeObserver(resize);observer.observe(el);resize();
      sceneRef.current={scene,render,object:null};setError('');
    }catch(e){sceneRef.current=null;setError(e.message?.includes('WebGL')?'3D rendering is unavailable in this browser.':(e.message||'Could not draw this 3D view.'));}
    return ()=>{
      sceneRef.current=null;observer?.disconnect();if(controls&&render)controls.removeEventListener('change',render);controls?.dispose();if(scene)disposeObject(scene);
      if(renderer){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
    };
  },[mode]);

  useEffect(()=>{
    const state=sceneRef.current;if(!state)return;
    if(state.object){state.scene.remove(state.object);disposeObject(state.object);state.object=null;}
    try{
      state.object=mode==='surface'?surfaceMesh(settledExpression):shapeMesh(shape,dimensions);
      state.scene.add(state.object);setError('');
    }catch(e){setError(e.message||'Could not draw this 3D view.');}
    state.render();
  },[mode,settledExpression,shape,dimensionKey]);
  return <div className={`three-scene ${large?'three-scene-large':''}`} aria-label={mode==='surface'?'Interactive 3D surface; drag to rotate':'Interactive 3D shape; drag to rotate'}><div className="three-canvas-host" ref={containerRef}/>{error&&<div className="three-error"><strong>Couldn’t show this view</strong><span>{error}</span><span>Try a supported expression or a browser with WebGL enabled.</span></div>}</div>;
}
