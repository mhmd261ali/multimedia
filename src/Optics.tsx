import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { motion, end, gallery } from "./data";

// Analytic strip lights reflected in machined titanium and coated glass.
const vertex = `
varying vec3 n,v,p;
void main(){
 p=position;
 vec4 eye=modelViewMatrix*vec4(position,1.);
 n=normalMatrix*normal;
 v=-eye.xyz;
 gl_Position=projectionMatrix*eye;
}`;
const fragment = `
varying vec3 n,v,p;
uniform vec3 tint;
uniform float kind;
float strip(float x,float width){return exp(-abs(x)/width);}
void main(){
 vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
 vec3 Q=refract(-V,N,.66);
 float f=pow(1.-abs(dot(N,V)),3.);
 float a=atan(p.z,p.x);
 float u=R.x+.24*R.y;
 float key=strip(u+.68,.065)+.43*strip(u-.84,.12);
 float soft=strip(u+.62,.36)+strip(u-.93,.27);
 vec3 cold=vec3(.52,.74,1.);
 vec3 c=vec3(.026,.032,.044)+(.13*soft+.65*key)*mix(cold,tint,.38);
 c+=.26*f*cold+.17*strip(R.y-.63,.1);
 float alpha=1.;
 if(kind==1.){
 float tooth=smoothstep(-.7,.7,sin(220.*a));
 c*=.22+.73*tooth;
 }else if(kind==2.){
 c=c*1.6+.09;
 }else if(kind==3.){
 float r=length(p.xz);
 float band=length(p.xz+Q.xz*.55);
 c=vec3(.018,.045,.085)+.2*soft*cold+.45*f*tint;
 c+=vec3(.36,.23,.83)*strip(band-1.31,.105);
 c+=cold*(.65*key+strip(r-1.51,.028)+.36*strip(band-.92,.045));
 c+=vec3(.76,.9,1.)*1.35*strip(R.y+.12,.055)*smoothstep(.25,.9,-R.x);
 c+=tint*.45*strip(Q.x+.02,.13);
 alpha=min(.97,.53+f+key*.55+strip(r-1.51,.06));
 }else if(kind==4.){
 c+=.72*strip(fract(a*24.)-.5,.048)*smoothstep(.01,.035,p.y);
 c+=.95*strip(fract(a*6.)-.5,.015);
 }
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),alpha);
 #include <colorspace_fragment>
}`;
const layers = [
  [2.86, 1.06, 0.21, 0],
  [2.69, 1.055, 0.028, 2],
  [2.55, 1.04, 0.17, 1],
  [1.9, 0.99, 0.36, 3],
  [1.29, 0.94, 0.06, 2],
  [1.14, 0.96, 0.16, 0],
  [0.6, 0.86, -0.23, 3],
  [0, 1, 0.17, 0],
  [-0.13, 1, 0.032, 2],
  [-0.74, 0.96, 0.38, 3],
  [-1.42, 1.05, 0.15, 4],
  [-1.72, 1.06, 0.38, 1],
  [-1.97, 1.05, 0.045, 2],
  [-2.48, 0.94, 0.28, 3],
  [-2.98, 1, 0.16, 0],
  [-3.1, 1, 0.04, 2],
];
function geometry(h: number, glass: boolean, low: boolean) {
  const points: T.Vector2[] = [];
  const add = (r: number, y: number) => points.push(new T.Vector2(r, y));
  if (glass) {
    for (let i = 0; i <= 24; i++) {
      const x = i / 24;
      add(1.55 * x, -0.065 - Math.abs(h) * 0.47 * (1 - x * x));
    }
    for (let i = 24; i >= 0; i--) {
      const x = i / 24;
      add(1.55 * x, 0.065 + h * 0.76 * (1 - x * x) + (h < 0 ? 0.19 : 0));
    }
  } else {
    const b = h / 2,
      d = Math.min(0.024, b * 0.6);
    add(1.39, -b);
    add(1.57, -b);
    add(1.6, d - b);
    add(1.6, b - d);
    add(1.57, b);
    add(1.5, b);
    add(1.48, b - d);
    add(1.39, b - d);
    add(1.39, -b);
  }
  return new T.LatheGeometry(points, low ? 72 : 160);
}
const target = new T.Color();
export function Optics({ low }: { low: boolean }) {
  const group = useRef<T.Group>(null!);
  const tint = useMemo(() => ({ value: new T.Color("#93c9e7") }), []);
  const materials = useMemo(
    () =>
      Array.from(
        { length: 5 },
        (_, kind) =>
          new T.ShaderMaterial({
            vertexShader: vertex,
            fragmentShader: fragment,
            uniforms: { kind: { value: kind }, tint },
            transparent: kind === 3,
            depthWrite: kind !== 3,
            side: kind === 3 ? T.FrontSide : T.DoubleSide,
          }),
      ),
    [tint],
  );
  const shapes = useMemo(
    () => layers.map(([, , h, k]) => geometry(h, k === 3, low)),
    [low],
  );
  useEffect(() => () => shapes.forEach((shape) => shape.dispose()), [shapes]);
  useEffect(
    () => () => materials.forEach((material) => material.dispose()),
    [materials],
  );
  useFrame(({ clock }, dt) => {
    const s = motion.position,
      t = clock.elapsedTime,
      join = T.MathUtils.smoothstep(s, end - 1, end);
    tint.value.lerp(
      target.set(gallery[Math.round(s) - 1]?.accentColor || "#93c9e7"),
      1 - Math.exp(-dt * 4),
    );
    const g = group.current;
    g.rotation.set(
      0.36 + join * 1.21 + 0.045 * Math.sin(t * 0.4),
      0,
      -0.24 * (1 - join),
    );
    g.children.forEach((mesh, i) => {
      const y = layers[i]?.[0] ?? 0;
      mesh.position.y = T.MathUtils.lerp(
        y + 0.038 * Math.sin(t + i),
        y * 0.39,
        join,
      );
      mesh.rotation.y = t * (i % 2 ? 0.043 : -0.035) + i;
      mesh.rotation.z = 0.027 * Math.sin(t * 0.51 + i) * (1 - join);
    });
  });
  return (
    <group ref={group}>
      {layers.map(([, scale, , k], i) => (
        <mesh
          key={i}
          scale={[scale, 1, scale]}
          geometry={shapes[i]}
          material={materials[k]}
        />
      ))}
      <group>
        {Array.from({ length: 12 }, (_, i) => (
          <group key={i} rotation-y={(i * Math.PI) / 6}>
            <mesh position={[0.97, i * 0.001, 0]} rotation-y={0.49}>
              <boxGeometry args={[0.84, 0.022, 0.69]} />
              <meshStandardMaterial
                color={i % 2 ? "#313745" : "#202532"}
                metalness={0.65}
                roughness={0.38}
              />
            </mesh>
          </group>
        ))}
      </group>
      <mesh>
        <cylinderGeometry args={[0.009, 0.009, 19, 8]} />
        <meshBasicMaterial color="#b8e7ff" transparent opacity={0.77} />
      </mesh>
      {[0.04, 0.09, 0.17, 0.32].map((r) => (
        <mesh key={r}>
          <cylinderGeometry args={[r, r, 19, 12]} />
          <meshBasicMaterial
            color="#76baff"
            blending={T.AdditiveBlending}
            transparent
            depthWrite={false}
            opacity={0.003 / r}
          />
        </mesh>
      ))}
    </group>
  );
}
