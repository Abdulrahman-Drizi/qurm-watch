import React, {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {seeded,type Debris} from './model';
import {constants} from './assumptions';

type Props = {items:Debris[], time:number, cameraName:string};
const channel = (z:number) => 7*Math.sin(z*.074);
const bed = (x:number,z:number) => -.85 + 1.6*(1-Math.exp(-Math.abs(x-channel(z))*.12));
const cameras:Record<string,number[]> = {Overview:[25,20,33], 'Root level':[5,2,9], Crew:[16,4,10], Drone:[1,45,6]};
export default function Scene(props:Props) {
  const mount = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const state = useRef(props);
  state.current = props;
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    const el = mount.current!;
    let renderer:T.WebGLRenderer;
    try { renderer = new T.WebGLRenderer({antialias:true,alpha:false}); } catch {setFailed(true);return;}
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    el.appendChild(renderer.domElement);
    const scene = new T.Scene();
    scene.background = new T.Color(0xc4d0b8);
    scene.fog = new T.FogExp2(0xb6c4ab,.009);
    const camera = new T.PerspectiveCamera(48,1,.1,200);
    camera.position.set(25,20,33);
    scene.add(new T.HemisphereLight(0xffe9cc,0x637768,1.8));
    const sun = new T.DirectionalLight(0xffc383,2.4); sun.position.set(-40,14,-18); scene.add(sun);
    const terrain = new T.PlaneGeometry(110,120,100,100); terrain.rotateX(-Math.PI/2);
    const vertices=terrain.attributes.position;
    for(let i=0;i<vertices.count;i++) vertices.setY(i,bed(vertices.getX(i),vertices.getZ(i)));
    terrain.computeVertexNormals();
    scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({color:0x97794f,roughness:.98})));
    const water = new T.Mesh(new T.PlaneGeometry(110,120,80,80),new T.ShaderMaterial({
      uniforms:{t:{value:0}}, transparent:true,
      vertexShader:'uniform float t; varying float wave; void main(){vec3 p=position;wave=sin(p.x*1.4+t)*cos(p.y*.73+t*.7);p.z+=wave*.035;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader:'varying float wave; void main(){gl_FragColor=vec4(vec3(.055,.38,.38)+wave*.045,.78);}'
    })); water.rotation.x=-Math.PI/2;scene.add(water);
    const random=seeded(712);
    const instances=(geo:T.BufferGeometry,color:number,count:number)=>{
      const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color,flatShading:true}),count);
      scene.add(mesh);return mesh;
    };
    const trunks=instances(new T.CylinderGeometry(.12,.18,1.55,5),0x62503c,1500);
    const crowns=instances(new T.IcosahedronGeometry(1,0),0x537e52,1500);
    const roots=instances(new T.ConeGeometry(.055,.65,4),0x67503e,12000);
    const dummy=new T.Object3D();
    function place(mesh:T.InstancedMesh,i:number,x:number,y:number,z:number,a:number,b:number,c:number){
      dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.y=random()*6;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    }
    for(let i=0;i<1500;i++){
      const z=(random()-.5)*104;
      const x=channel(z)+(i%2?1:-1)*(7 + 3*Math.sin(z*.14) + random()*40);
      const y=bed(x,z), size=.65+random()*.6;
      place(trunks,i,x,y+.65,z,size,1,size);place(crowns,i,x,y+1.65,z,size*1.45,size,size*1.35);
      for(let j=0;j<8;j++){const rx=x+(random()-.5)*4, rz=z+(random()-.5)*4;place(roots,i*8+j,rx,bed(rx,rz)+.24,rz,1,1,1);}
    }
    const net = new T.PlaneGeometry(2.3,1.25,10,6);
    net.rotateX(-Math.PI/2);
    const knots = net.attributes.position;
    for(let i=0;i<knots.count;i++) knots.setY(i,.25*Math.cos(knots.getX(i)*2)+.14*Math.sin(knots.getZ(i)*4));
    net.computeVertexNormals();
    const bottles=new T.CylinderGeometry(.12,.1,.45,6), bags=new T.OctahedronGeometry(.26);
    const items=props.items.map(d=>{
      const mesh=new T.Mesh(d.kind==='net'?net:d.kind==='bag'?bags:bottles,new T.MeshStandardMaterial({color:d.kind==='net'?0xc38526:0xe4debd}));
      if (d.kind==='net') { mesh.material.wireframe=true; mesh.material.side=T.DoubleSide; }
      scene.add(mesh);return mesh;
    });
    const person=(color:number)=>{
      const group=new T.Group();const mat=new T.MeshStandardMaterial({color});
      const body=new T.Mesh(new T.CapsuleGeometry(.19,.55,3,6),mat);body.position.y=.58;
      const head=new T.Mesh(new T.SphereGeometry(.17,6,6),mat);head.position.y=1.18;
      group.add(body,head);scene.add(group);return group;
    };
    const crew=person(0xffac44),visitor=person(0xd4eee1);
    const pin=new T.Mesh(new T.ConeGeometry(.26,.75,8),new T.MeshBasicMaterial({color:0xffc864}));pin.rotation.z=Math.PI;scene.add(pin);
    const target=new T.Vector3();
    const projected=new T.Vector3();
    const resize=new ResizeObserver(()=>{renderer.setSize(el.clientWidth,el.clientHeight);camera.aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.updateProjectionMatrix();});resize.observe(el);
    function draw(ms:number){
      if(document.hidden)return;
      const {time,cameraName}=state.current;
      water.position.y=.17-.46*Math.cos(time*2*Math.PI/constants.cycle);
      water.material.uniforms.t.value=time*4;
      props.items.forEach((d,i)=>{
        const mesh=items[i];mesh.visible=time>=d.arrival && time<d.removed;
        const f=Math.max(0,Math.min(1,(time-d.arrival)/(d.caught-d.arrival)));
        const z=(i===0?0:(d.lane-.5)*48)-(1-f)*6;
        mesh.position.set(channel(z)+f*4,Math.max(water.position.y,bed(channel(z)+f*4,z))+.14,z);
        mesh.material.emissive.setHex(d.kind==='net' && time>=d.caught ? 0xff9b22:0);mesh.material.emissiveIntensity=.4+.3*Math.sin(ms*.004);
      });
      const d=props.items[0];
      visitor.position.set(6,bed(6,0),0);visitor.visible=time>=d.caught && time<=d.located;
      pin.visible=time>=d.reported;pin.position.set(4,1.7+Math.max(0,1-(time-d.reported))*2,0);
      pin.material.color.setHex(time>=d.verified?0x51f4a4:0xffbc5a);
      crew.visible=time>=d.reported && time<=d.verified;
      const x=4+8*(1-Math.min(1,Math.max(0,(time-d.reported)/Math.max(.01,d.removed-d.reported))));
      crew.position.set(x,bed(x,1)+.04*Math.sin(time*13),1);
      const [cx,cy,cz]=cameras[cameraName];target.set(cx,cy,cz);camera.position.lerp(target,.06);camera.lookAt(4,.45,0);
      renderer.render(scene,camera);
      if (label.current) {
        const trackingCrew = cameraName === 'Crew' && crew.visible;
        projected.copy(trackingCrew ? crew.position : items[0].position);
        projected.y += trackingCrew ? 1.7 : .7;
        projected.project(camera);
        label.current.hidden = (!trackingCrew && !items[0].visible) || Math.abs(projected.x) > .85 || Math.abs(projected.y) > .85 || projected.z > 1;
        label.current.textContent = trackingCrew ? 'Cleanup crew' : time >= d.caught ? 'Caught net' : 'Drifting net';
        label.current.style.transform = 'translate('+((projected.x+1)*el.clientWidth/2)+'px,'+((1-projected.y)*el.clientHeight/2)+'px)';
      }
    }
    renderer.setAnimationLoop(draw);
    return ()=>{renderer.setAnimationLoop(null);resize.disconnect();
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose();}});
      renderer.dispose();renderer.domElement.remove();};
  },[props.items]);
  return <div className="lagoon-scene" ref={mount}>{failed ? <div className="lagoon-poster" role="img" aria-label="Illustrative lagoon overview"/> : <span ref={label} hidden className="patch-label"/>}</div>;
}
