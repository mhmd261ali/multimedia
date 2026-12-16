import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

// Extract only bright highlights from blurred mip levels, preserving transparent sky.
export function Bloom() {
  const size = useThree((state) => state.size);
  const pass = useMemo(() => {
    const target = new T.WebGLRenderTarget(1, 1, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    target.texture.colorSpace = T.SRGBColorSpace;
    const material = new T.ShaderMaterial({
      uniforms: { frame: { value: target.texture } },
      vertexShader:
        "varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `
 uniform sampler2D frame;
 varying vec2 coord;
 vec3 glow(float level){
 vec3 c=textureLod(frame,coord,level).rgb;
 return c*smoothstep(.14,.76,max(c.b,max(c.r,c.g)));
 }
 void main(){
 vec4 base=texture2D(frame,coord);
 vec3 light=glow(3.)*.095+glow(5.)*.11;
 gl_FragColor=vec4(base.rgb+light,base.a);
 #include <colorspace_fragment>
 gl_FragColor.rgb*=mix(.42,1.,base.a);
 }`,
    });
    const quad = new FullScreenQuad(material);
    return { target, quad, material };
  }, []);
  useEffect(
    () => () => {
      pass.quad.dispose();
      pass.material.dispose();
      pass.target.dispose();
    },
    [pass],
  );
  useFrame(({ gl, scene, camera }) => {
    if (size.width < 1050 || gl.capabilities.maxSamples < 2) {
      gl.render(scene, camera);
      return;
    }
    const dpr = gl.getPixelRatio();
    pass.target.samples = 2;
    pass.target.setSize(
      Math.floor(size.width * dpr),
      Math.floor(size.height * dpr),
    );
    // Keep reel textures on their own layer so only the scene gets bloom.
    const mask = camera.layers.mask;
    camera.layers.set(0);
    gl.setRenderTarget(pass.target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    pass.quad.render(gl);
    camera.layers.set(1);
    const autoClear = gl.autoClear;
    gl.autoClear = false;
    gl.clearDepth();
    gl.render(scene, camera);
    gl.autoClear = autoClear;
    camera.layers.mask = mask;
  }, 1);
  return null;
}
