import { useReel } from "./reels";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, AdaptiveDpr } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as T from "three";
import { loadImage } from "./media";
import { Bloom } from "./Bloom";
import { Optics } from "./Optics";
import { count, end, motion, gallery, services, type Slide } from "./data";
const step = 1.15,
  pitch = 5.3;
// Ease the mobile orbit through a reversal between Services and Work.
function orbit(position: number, mobile: boolean) {
  if (!mobile || position <= services.length) return step * position;
  const distance = position - services.length;
  return (
    step *
    (services.length +
      (distance < 1 ? distance * (1 - distance) : 1 - distance))
  );
}
export type Props = {
  active: number;
  sound: boolean;
  paused: boolean;
  open: () => void;
  fail: () => void;
  ready: () => void;
};
function Screen({
  index,
  project,
  active,
  sound,
  paused,
  open,
}: { index: number; project: Slide } & Props) {
  const side = index <= services.length ? 1 : -1;
  const frameRatio = 9 / 16;
  const group = useRef<T.Group>(null!);
  const mat = useRef<T.MeshBasicMaterial>(null!);
  const playing = active === index && !paused;
  const [video] = useState(() => document.createElement("video"));
  const [movie, setMovie] = useState<T.VideoTexture>();
  const [poster, setPoster] = useState<T.Texture>();
  const gl = useThree((state) => state.gl);
  const nearby = Math.abs(active - index) <= 1;
  useEffect(() => {
    let disposed = false;
    const t = new T.Texture();
    loadImage(project.posterUrl).then((image) => {
      if (disposed || !image.naturalWidth) return;
      t.image = image;
      t.needsUpdate = true;
      t.colorSpace = T.SRGBColorSpace;
      const ratio = t.image.width / t.image.height / frameRatio;
      t.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
      const focusX = "focusX" in project ? project.focusX : 0.5;
      t.offset.set((1 - t.repeat.x) * focusX, (1 - t.repeat.y) / 2);
      if (project.videoUrl) gl.initTexture(t);
      setPoster(t);
    });
    return () => {
      disposed = true;
      t.dispose();
    };
  }, [project, frameRatio, gl]);
  useReel(video, nearby ? project.videoUrl : "", active === index);
  useEffect(() => {
    if (!nearby || !project.videoUrl) return;
    video.playsInline = true;
    video.loop = true;
    video.muted = true;
    let tex: T.VideoTexture | undefined;
    // A preloaded video can fire loadeddata before the mobile decoder has
    // presented anything. Keep the thumbnail until playback produces a frame.
    let frame: number | undefined;
    function reveal() {
      if (!tex && !video.paused && video.readyState >= 2) {
        tex = new T.VideoTexture(video);
        tex.colorSpace = T.SRGBColorSpace;
        tex.needsUpdate = true;
        setMovie(tex);
      }
    }
    video.onplaying = () => {
      if (tex) return;
      if (typeof video.requestVideoFrameCallback === "function") {
        frame = video.requestVideoFrameCallback(reveal);
      } else {
        reveal();
      }
    };
    return () => {
      video.onplaying = null;
      if (frame !== undefined) video.cancelVideoFrameCallback(frame);
      tex?.dispose();
      setMovie(undefined);
    };
  }, [nearby, project, video]);
  useEffect(() => {
    function play() {
      if (!video.hasAttribute("src") || !playing || document.hidden) {
        video.pause();
        return;
      }
      video.muted = !sound;
      video.play().catch((e) => {
        if (e.name === "NotAllowedError") {
          video.muted = true;
          void video.play().catch(() => {});
        }
      });
    }
    play();
    document.addEventListener("visibilitychange", play);
    return () => document.removeEventListener("visibilitychange", play);
  }, [video, playing, sound]);
  useFrame(({ size }) => {
    const s = motion.position,
      delta = index - s,
      d = Math.abs(delta);
    const aspect = size.width / size.height,
      mobile = aspect < 1.13;
    const heading = orbit(index, mobile);
    const angle = heading + (mobile ? 0 : 0.88 * side);
    const radius = mobile ? 1.9 : 3.55;
    const g = group.current;
    g.position.set(
      radius * Math.sin(angle),
      -pitch * index + (mobile ? 1.07 : 0),
      radius * Math.cos(angle),
    );
    g.rotation.y = heading - 0.11 * side;
    const h = mobile ? Math.min(2.48, aspect * 7) : 4.05;
    g.scale.set(h * frameRatio, h, 1);
    g.visible = !!(poster || movie) && d < 1.48 && s > 0.34 && s < count + 0.85;
    mat.current.color.setScalar(
      project.videoUrl ? 1 : Math.max(0.14, 1 - d * 0.87),
    );
  });
  const map = movie || poster;
  return (
    <group
      ref={group}
      onClick={() => project.videoUrl && active === index && open()}
      onPointerOver={() => {
        if (project.videoUrl && active === index)
          document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <mesh layers-mask={project.videoUrl ? 2 : 1}>
        <planeGeometry />
        <meshBasicMaterial
          ref={mat}
          key={movie ? "video" : poster ? "poster" : "blank"}
          map={map}
          toneMapped={false}
        />
      </mesh>
      {!project.videoUrl && (
        <mesh position-z={0.006}>
          <planeGeometry />
          <meshBasicMaterial
            color="#e3eeff"
            transparent
            opacity={0.004}
            depthWrite={false}
          />
        </mesh>
      )}
      <mesh
        layers-mask={project.videoUrl ? 2 : 1}
        position-z={-0.009}
        scale={[1.004, 1.007, 1]}
      >
        <planeGeometry />
        <meshBasicMaterial color="#94afc4" />
      </mesh>
    </group>
  );
}
function Stage(props: Props) {
  const rig = useRef<T.Group>(null!),
    sculpture = useRef<T.Group>(null!);
  const { gl, size } = useThree();
  const low = size.width < 950;
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", props.fail);
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(props.ready);
    });
    return () => {
      cancelAnimationFrame(id);
      canvas.removeEventListener("webglcontextlost", props.fail);
    };
  }, []);
  const glow = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!,
      gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "white");
    gradient.addColorStop(0.12, "#628edb");
    gradient.addColorStop(1, "black");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }, []);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ camera, pointer }, dt) => {
    const s = motion.position,
      aspect = size.width / size.height,
      mobile = aspect < 1.13;
    const work =
      T.MathUtils.smoothstep(s, 0, 1) *
      (1 - T.MathUtils.smoothstep(s, count, count + 1));
    const finish = T.MathUtils.smoothstep(s, end - 1, end);
    const heading = orbit(s, mobile);
    rig.current.rotation.y = -heading;
    rig.current.position.y = s * pitch;
    camera.position.z = 10 - finish * 1.8;
    camera.position.x = T.MathUtils.damp(
      camera.position.x,
      mobile ? 0 : -pointer.x * 0.095,
      4,
      dt,
    );
    const side =
      1 - 2 * T.MathUtils.smoothstep(s, services.length, services.length + 1);
    const offset = mobile
      ? 0.22 * side * work
      : T.MathUtils.lerp(0.395, side * (0.34 - 0.945 / aspect), work);
    camera.projectionMatrix.elements[8] = -offset;
    camera.projectionMatrix.elements[9] = mobile ? -0.39 * (1 - work) : 0;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const g = sculpture.current;
    g.position.y =
      -pitch * s +
      (mobile ? work * 0.55 : 0) +
      0.68 * Math.sin(s * Math.PI * 2);
    g.rotation.y = heading;
    g.position.x = 0;
    g.position.z = 0;
    g.translateZ(-work * 1.6);
    g.translateX(work * side * (mobile ? -2.6 * aspect : 4.88 - aspect * 1.86));
    g.scale.setScalar(
      (mobile
        ? Math.min(0.59, aspect * 1.05)
        : Math.min(0.866, aspect * 0.62)) *
        (1 - 0.33 * work),
    );
  });
  return (
    <>
      <Bloom />
      <AdaptiveDpr />
      <ambientLight intensity={1.1} />
      <directionalLight position={[-5, 7, 4]} intensity={4} />
      <group ref={rig}>
        <group ref={sculpture}>
          <Optics low={low} />
          {!low &&
            [2, 0.43, -0.74].map((y) => (
              <sprite
                key={y}
                visible={y !== 2 || props.active !== end}
                position={[0.24 * y, y, 0.37 * y + 0.2]}
                scale={[2.3, 0.42, 1]}
              >
                <spriteMaterial
                  map={glow}
                  transparent
                  blending={T.AdditiveBlending}
                  depthWrite={false}
                  opacity={0.47}
                />
              </sprite>
            ))}
        </group>
        {gallery.map(
          (p, i) =>
            Math.abs(props.active - i - 1) <= 2 && (
              <Screen key={p.title} {...props} project={p} index={i + 1} />
            ),
        )}
        <Sparkles
          count={low ? 900 : 4200}
          size={low ? 2 : 1.65}
          scale={[24, end * pitch + 18, 10]}
          position={[0, (-end * pitch) / 2, -3.3]}
          color="#c6ddff"
          speed={0.23}
          opacity={0.64}
        />
      </group>
    </>
  );
}
export default function Scene(props: Props) {
  return (
    <Canvas
      onCreated={({ camera, raycaster }) => {
        camera.layers.enable(1);
        raycaster.layers.enable(1);
      }}
      dpr={[1, innerWidth < 950 ? 1.15 : 1.65]}
      camera={{ fov: 41, position: [0, 0, 10] }}
      gl={{ alpha: true, antialias: true }}
    >
      <Stage {...props} />
    </Canvas>
  );
}
