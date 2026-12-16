import { useReel } from "./reels";
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { whatsappUrl } from "./data";
import {
  Aperture,
  ArrowDown,
  ArrowUpRight,
  Maximize,
  Minimize,
  X,
  Play,
} from "lucide-react";
import Lenis from "lenis";
import gsap from "gsap";
import {
  business,
  cameraClips,
  cameraChapter,
  services,
  end,
  motion,
  num,
  projects,
  reduced,
  type Project,
} from "./data";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "lenis/dist/lenis.css";
import "./style.css";
import { prepareLens } from "./lens";
import { opening, cameraImages } from "./media";
const Scene = lazy(async () => {
  const [scene] = await Promise.all([import("./Scene"), prepareLens()]);
  return scene;
});
class Boundary extends Component<
  { children: ReactNode; fail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Dialog({
  close,
  project,
  sound,
}: {
  close: () => void;
  project?: Project;
  sound: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(false);
  const [embedReady, setEmbedReady] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-label={project?.title || "Let’s have a talk"}
    >
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {project ? (
        error && !project.reelUrl ? (
          <a href={project.videoUrl}>
            Open video directly <ArrowUpRight />
          </a>
        ) : error || !project.videoUrl ? (
          <div className="reelPlayer">
            {!embedReady && (
              <div
                className="reelLoading"
                style={{ backgroundImage: "url(" + project.posterUrl + ")" }}
              >
                <small role="status">Loading reel…</small>
              </div>
            )}
            <iframe
              style={{ opacity: embedReady ? 1 : 0 }}
              onLoad={() => setEmbedReady(true)}
              key={project.reelUrl}
              src={project.reelUrl + "embed/"}
              title={project.title + " on Instagram"}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
            />
            <a href={project.reelUrl} target="_blank" rel="noopener noreferrer">
              Open on Instagram <ArrowUpRight size={18} />
            </a>
          </div>
        ) : (
          <video
            autoPlay
            muted={!sound}
            controls
            playsInline
            poster={project.posterUrl}
            style={{ backgroundImage: `url("${project.posterUrl}")` }}
            src={project.videoUrl}
            onError={() => setError(true)}
          />
        )
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const values = new FormData(e.currentTarget);
            const message = encodeURIComponent(
              Array.from(values.values()).join("\n\n"),
            );
            location.href = business.email
              ? "mailto:" +
                business.email +
                "?subject=Session%20inquiry&body=" +
                message
              : whatsappUrl + "?text=" + message;
          }}
        >
          <h2>Let’s have a talk</h2>
          <label>
            Your name
            <input name="name" required autoComplete="name" />
          </label>
          <label>
            Email
            <input name="email" required type="email" autoComplete="email" />
          </label>
          <label>
            Tell us about your project
            <textarea name="project" rows={3} required />
          </label>
          <button className="cta">
            {business.email ? "Open email draft" : "Continue to WhatsApp"}{" "}
            <ArrowUpRight />
          </button>
        </form>
      )}
    </dialog>
  );
}
function CameraReel({
  clip,
  active,
  sound,
  poster,
}: {
  clip: (typeof cameraClips)[number];
  active: boolean;
  sound: boolean;
  poster: string;
}) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  useReel(video, clip.videoUrl, active || reduced);
  useEffect(() => {
    if (!video || !active) return;
    if (!reduced) {
      video.play().catch(() => {
        if (!video.muted && video.isConnected && !video.inert) {
          video.muted = true;
          void video.play().catch(() => {});
        }
      });
    }
    return () => video.pause();
  }, [video, active]);

  return (
    <video
      ref={setVideo}
      aria-label={clip.title}
      inert={!active}
      poster={poster}
      style={{ backgroundImage: `url("${poster}")` }}
      muted={!sound || !active}
      loop
      playsInline
      controls={active}
    />
  );
}
function CameraGallery({ index, sound }: { index: number; sound: boolean }) {
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  useEffect(() => {
    void cameraImages.then(setImages);
  }, []);
  const current = cameraClips[index];
  const caption = (
    <>
      {num(index + 1)} / {num(cameraClips.length)} {current.title}
    </>
  );
  return (
    <>
      <small className="label">
        {current.reelUrl ? (
          <a href={current.reelUrl} target="_blank" rel="noopener noreferrer">
            {caption} ↗
          </a>
        ) : (
          caption
        )}
      </small>
      <div
        className="cameraBody"
        style={
          images[0]
            ? { backgroundImage: "url(" + images[0].src + ")" }
            : undefined
        }
      >
        <div className="cameraScreen">
          <div className="cameraStrip">
            {cameraClips.map((clip, i) => (
              <CameraReel
                key={clip.videoUrl}
                clip={clip}
                active={index === i}
                sound={sound}
                poster={images[i + 1]?.src ?? clip.posterUrl}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function App() {
  const [active, setActive] = useState(0),
    [sound, setSound] = useState(false),
    [modal, setModal] = useState(false);
  const [flat, setFlat] = useState(
    () => reduced || !document.createElement("canvas").getContext("webgl2"),
  );

  const [sceneReady, setSceneReady] = useState(false);
  const [phase, setPhase] = useState<
    "loading" | "mark" | "text" | "branded" | "capture" | "done"
  >("loading");
  const [missing, setMissing] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(0);
  useEffect(() => {
    const assets = ["/mark.png", "/wordmark.png", "/aperture.jpg"];
    void Promise.all(
      assets.map(async (src) => {
        const img = new Image();
        img.src = src;
        try {
          await img.decode();
        } catch {
          return src;
        }
      }),
    ).then((results) => {
      setMissing(results.filter((src): src is string => !!src));
      setPhase("mark");
    });
    for (const task of [opening, document.fonts.ready]) {
      task.then(() => setLoaded((n) => n + 1));
    }
  }, []);
  useEffect(() => {
    if (flat || sceneReady) return;
    const timer = setTimeout(() => setFlat(true), 10000);
    return () => clearTimeout(timer);
  }, [flat, sceneReady]);
  const prepared = (flat || sceneReady) && loaded === 2;
  useEffect(() => {
    if (phase === "branded" && prepared) {
      setPhase(
        reduced || missing.includes("/aperture.jpg") ? "done" : "capture",
      );
      return;
    }
    if (phase !== "mark" && phase !== "text") return;
    // Start each dwell interval only after a paint opportunity.
    let timer = 0;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        timer = window.setTimeout(
          () => setPhase(phase === "mark" ? "text" : "branded"),
          phase === "mark" ? 500 : 650,
        );
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [phase, phase === "branded" && prepared, missing]);
  const capture = phase === "capture";
  const ready = phase === "done";
  const showText = phase === "text" || phase === "branded";
  const [full, setFull] = useState(false);
  const lenis = useRef<Lenis | null>(null);
  const service = services[active - 1];
  const project = projects[active - services.length - 1];
  const inCamera = active >= cameraChapter && active < end;
  const dots = project ? projects : services;
  const offset = project ? services.length : 0;
  const swipeLimit = useRef<number | null>(null);
  const go = (n: number) => {
    if (!ready) return;
    swipeLimit.current = null;
    const y = n * document.documentElement.clientHeight;
    if (lenis.current)
      lenis.current.scrollTo(y, {
        duration: Math.min(2, 0.95 + 0.18 * Math.abs(motion.position - n)),
      });
    else window.scrollTo(0, y);
  };
  useEffect(() => {
    const l = reduced ? null : new Lenis({ lerp: 0.092 });
    lenis.current = l;
    // A wheel notch is much shorter than a fullscreen chapter. Group trackpad
    // momentum into the same gesture so it can't skip the next clip.
    let wheelDistance = 0;
    let lastWheel = -Infinity;
    let lastStep = -Infinity;
    let stepped = false;
    let entering = false;
    const videoStarts = [services.length + 1, cameraChapter];
    function startSwipe() {
      swipeLimit.current =
        videoStarts.find((n) => scrollY / height < n - 0.5) ?? null;
    }
    function limitSwipe() {
      const limit = swipeLimit.current;
      if (limit !== null && scrollY > limit * height) {
        window.scrollTo(0, limit * height);
      }
    }
    function clearSwipe() {
      swipeLimit.current = null;
    }
    window.addEventListener("keydown", clearSwipe);
    window.addEventListener("scrollend", clearSwipe);
    window.addEventListener("touchstart", startSwipe, { passive: true });
    window.addEventListener("scroll", limitSwipe);
    function pageWheel(event: WheelEvent) {
      if (
        event.ctrlKey ||
        event.defaultPrevented ||
        !event.cancelable ||
        !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        document.body.style.overflow === "hidden" ||
        document.fullscreenElement instanceof HTMLVideoElement
      )
        return;
      const now = performance.now();
      const height = document.documentElement.clientHeight;
      const current = Math.round(scrollY / height);
      swipeLimit.current = null;
      if (
        (now - lastWheel > (entering ? 300 : 200) &&
          (!entering || now - lastStep > 900)) ||
        (!entering && now - lastStep > 600 && stepped)
      ) {
        wheelDistance = 0;
        stepped = false;
        entering = false;
      }
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const delta = event.deltaY * unit;
      // Catch the crossing before Lenis builds a destination past clip one.
      const destination = Math.max(scrollY, l?.targetScroll ?? 0) + delta;
      const entry =
        delta > 0 &&
        videoStarts.find(
          (n) => current < n && destination >= (n - 0.5) * height,
        );
      // Handle page movement in capture phase, before canvas or media controls
      // can consume the wheel event. Don't let Lenis process the same delta twice.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!entry && !stepped && (current < cameraChapter || current >= end)) {
        clearTimeout(settle);
        if (l)
          l.scrollTo(l.targetScroll + delta, {
            programmatic: false,
            lerp: 0.092,
          });
        else window.scrollBy(0, delta);
        return;
      }
      lastWheel = now;
      if (stepped) return;
      wheelDistance += delta;
      if (!entry && Math.abs(wheelDistance) < 32) return;
      stepped = true;
      entering = !!entry;
      lastStep = now;
      const wheelTarget = entry || current + Math.sign(wheelDistance);
      clearTimeout(settle);
      if (l) l.scrollTo(wheelTarget * height, { duration: 0.55 });
      else window.scrollTo(0, wheelTarget * height);
    }
    window.addEventListener("wheel", pageWheel, {
      capture: true,
      passive: false,
    });
    const tick = (t: number) => l?.raf(t * 1000);
    gsap.ticker.add(tick);
    let previous = -1;
    let height = document.documentElement.clientHeight;
    function resize() {
      const next = document.documentElement.clientHeight;
      if (next === height) return;
      // On fullscreen exit the browser can clamp scrollY before resize fires.
      const position = motion.position;
      clearTimeout(settle);
      stepped = false;
      wheelDistance = 0;
      height = next;
      l?.resize();
      if (l) l.scrollTo(position * next, { immediate: true });
      else window.scrollTo(0, position * next);
      update();
    }
    window.addEventListener("resize", resize);
    let settle = 0;
    function snap() {
      clearTimeout(settle);
      if (l)
        settle = window.setTimeout(() => {
          const n = Math.round(motion.position);
          if (Math.abs(n - motion.position) > 0.02 && !l.isScrolling)
            l.scrollTo(n * height, { duration: 0.62 });
        }, 260);
    }
    window.addEventListener("scroll", snap);
    const update = () => {
      if (height !== document.documentElement.clientHeight) return;
      const s = Math.max(0, Math.min(end, scrollY / height));
      motion.position = s;
      const next = Math.round(s);
      const inside = s >= cameraChapter && s <= end - 1;
      if (next >= cameraChapter && next < end) {
        const position = Math.max(
          0,
          Math.min(cameraClips.length - 1, s - cameraChapter),
        );
        const base = Math.floor(position);
        const t = Math.min(1, Math.max(0, (position - base - 0.25) * 2));
        const slide = reduced
          ? Math.round(position)
          : base + t * t * (3 - 2 * t);
        document.documentElement.style.setProperty(
          "--gallery-x",
          -100 * slide + "%",
        );
      }
      if (previous !== next) {
        previous = next;
        setActive(next);
        document.body.style.cursor = "";
      }
      document.documentElement.style.setProperty(
        "--fade",
        String(
          reduced || inside
            ? 1
            : Math.max(0, Math.min(1, 2.2 - Math.abs(next - s) * 4.4)),
        ),
      );
    };
    window.addEventListener("scroll", update);
    l?.on("scroll", update);
    update();
    const fs = () => {
      setFull(!!document.fullscreenElement);
      resize();
    };
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("touchstart", startSwipe);
      window.removeEventListener("keydown", clearSwipe);
      window.removeEventListener("scrollend", clearSwipe);
      window.removeEventListener("scroll", limitSwipe);
      window.removeEventListener("wheel", pageWheel, true);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", snap);
      clearTimeout(settle);
      window.removeEventListener("scroll", update);
      gsap.ticker.remove(tick);
      l?.destroy();
      document.removeEventListener("fullscreenchange", fs);
    };
  }, []);
  useEffect(() => {
    if (modal || !ready) {
      lenis.current?.stop();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      lenis.current?.start();
    }
  }, [modal, ready]);
  const fail = () => {
    setFlat(true);
  };
  const accent = project?.accentColor || "#93c9e7";
  return (
    <div style={{ height: (end + 1) * 100 + "dvh" }}>
      <main
        inert={!ready}
        className={
          (ready ? "ready " : "") +
          (project ? "work mirrored " : service ? "work service " : "") +
          (flat ? "flat" : "")
        }
        style={{ "--accent": accent } as React.CSSProperties}
      >
        {flat ? (
          service ? (
            <img
              className="still"
              src={service.posterUrl}
              alt={service.alt}
              style={{ objectPosition: service.focusX * 100 + "% center" }}
            />
          ) : project ? (
            <button
              className="still"
              aria-label="Play video on this page"
              style={{ backgroundImage: "url(" + project.posterUrl + ")" }}
              onClick={() => setModal(true)}
            >
              <Play />
            </button>
          ) : (
            <div className="fallback">
              <Aperture strokeWidth={0.25} />
            </div>
          )
        ) : (
          <Boundary fail={fail}>
            <Suspense fallback={null}>
              <Scene
                active={active}
                paused={modal}
                sound={sound}
                open={() => setModal(true)}
                fail={fail}
                ready={() => setSceneReady(true)}
              />
            </Suspense>
          </Boundary>
        )}
        <svg
          style={{ position: "absolute" }}
          width="0"
          height="0"
          aria-hidden="true"
        >
          <defs>
            <filter id="brandInk" colorInterpolationFilters="sRGB">
              <feColorMatrix values="0 0 0 0 .84  0 0 0 0 .90  0 0 0 0 1  3 0 0 1 -2.46" />
            </filter>
          </defs>
        </svg>
        <header>
          <button
            className="brand"
            aria-label={business.name + " home"}
            onClick={() => go(0)}
          >
            <span className="introMark" />
            <span className="introText" />
          </button>
          <nav>
            {["Services", "Work", "Contact"].map((label, i) => (
              <button
                key={label}
                className={
                  [service, project, active === end][i] ? "selected" : ""
                }
                onClick={() => go([1, services.length + 1, end][i])}
              >
                {label}
              </button>
            ))}
            {projects.some((p) => p.videoUrl) && (
              <button
                aria-label="Sound"
                aria-pressed={sound}
                className="sound"
                onClick={() => setSound(!sound)}
              >
                <span>
                  {[6, 14, 22, 10, 17, 8, 13].map((h, i) => (
                    <i
                      key={i}
                      style={{ height: h, animationDelay: -i * 0.22 + "s" }}
                    />
                  ))}
                </span>
                <small>Sound {sound ? "on" : "off"}</small>
              </button>
            )}
          </nav>
        </header>
        {active < cameraChapter && (
          <aside>
            <small>{num(Math.max(1, active - offset))}</small>
            {dots.map((p, i) => (
              <button
                key={p.id}
                aria-label={p.title}
                aria-current={i === Math.max(0, active - offset - 1)}
                onClick={() => go(offset + i + 1)}
              />
            ))}
            <small>{num(dots.length)}</small>
          </aside>
        )}
        <section
          key={inCamera ? "camera" : active}
          className={inCamera ? "cameraChapter" : ""}
          aria-live="polite"
        >
          {active === 0 ? (
            <>
              <small className="label">Photography &amp; Cinematography</small>
              <h1>
                Beyond
                <br />
                the Lens
              </h1>
              <p>IN EVERY FRAME, A CREATIVE WORLD</p>
            </>
          ) : project ? (
            <>
              <small className="label">{project.id} / Selected work</small>
              <h2 className={project.title.length > 25 ? "longTitle" : ""}>
                {project.title}
              </h2>
              <strong>{project.category}</strong>
              <p>@{project.account}</p>
              <a
                className="cta"
                href={project.reelUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch reel <ArrowUpRight />
              </a>
            </>
          ) : inCamera ? (
            <CameraGallery index={active - cameraChapter} sound={sound} />
          ) : service ? (
            <>
              <small className="label">{service.id} / Services</small>
              <h2 className="longTitle">{service.title}</h2>
              <p>{service.description}</p>
            </>
          ) : (
            <>
              <small className="label">Contact</small>
              <h2>Let's create something worth remembering.</h2>
              <button className="cta talkButton" onClick={() => setModal(true)}>
                Let’s have a talk <ArrowUpRight />
              </button>
              <div className="links">
                {business.email && (
                  <a href={"mailto:" + business.email}>{business.email}</a>
                )}
                <a href={whatsappUrl} aria-label="WhatsApp" title="WhatsApp">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="currentColor"
                  >
                    <path
                      d="M3.8 17.1a9.6 9.6 0 1 1 3.5 3.3L2.3 22z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <path d="M8.5 6.8q.7-.2 1 .5l1 2.3q.2.5-.2 1l-.8 1q1.2 2.2 3.9 3.2l1-1.2q.3-.4.9-.2l2.2 1.1q.5.2.3 1.1c-.4 1.9-2.4 2.4-4.3 1.7-3.2-1.1-6.5-4.4-6.9-7.2-.2-1.6.9-3.1 1.9-3.3Z" />
                  </svg>
                </a>
                <a
                  href={business.instagram}
                  aria-label="Instagram"
                  title="Instagram"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                    <circle cx="12" cy="12" r="4.6" />
                    <circle
                      cx="17.8"
                      cy="6.3"
                      r="1.2"
                      fill="currentColor"
                      stroke="none"
                    />
                  </svg>
                </a>
                <a
                  href={business.facebook}
                  aria-label="Facebook"
                  title="Facebook"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="currentColor"
                  >
                    <path d="M22.5 12a10.5 10.5 0 1 0-12.1 10.38V15H7.7v-3h2.7V9.7c0-2.7 1.6-4.2 4.1-4.2 1.1 0 2.4.2 2.4.2v2.7h-1.4c-1.4 0-1.8.8-1.8 1.7V12h3.1l-.5 3h-2.6v7.37A10.5 10.5 0 0 0 22.5 12Z" />
                  </svg>
                </a>
              </div>
            </>
          )}
        </section>
        <footer>
          <button onClick={() => go(active === end ? 0 : active + 1)}>
            <span style={{ transform: active === end ? "rotate(180deg)" : "" }}>
              <ArrowDown size={19} />
            </span>
            <small>
              {active === end
                ? "Back to top"
                : active
                  ? "Scroll"
                  : "Scroll to explore"}
            </small>
          </button>
          <small>{project?.category}</small>
          {document.fullscreenEnabled && (
            <button
              aria-label="Toggle fullscreen"
              onClick={() =>
                void (
                  full
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                ).catch(() => {})
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </footer>
        {!ready && (
          <div
            className={capture ? "iris capture" : "iris"}
            onAnimationEnd={(e) => {
              if (e.animationName === "openLens") setPhase("done");
            }}
          >
            {!capture && phase !== "loading" && (
              <div
                className="introBrand"
                role="img"
                aria-label="Multimedia — A World of Creativity"
              >
                {missing.includes("/mark.png") ? (
                  <Aperture
                    style={{ position: "absolute", top: "40%", left: "48%" }}
                  />
                ) : (
                  <div className="introMark" />
                )}
                {showText &&
                  (missing.includes("/wordmark.png") ? (
                    <strong
                      style={{
                        position: "absolute",
                        top: "58%",
                        width: "100%",
                        textAlign: "center",
                      }}
                    >
                      MULTIMEDIA — A World of Creativity
                    </strong>
                  ) : (
                    <div className="introText" />
                  ))}
              </div>
            )}
            <div className="lensPhoto" role="img" aria-label="Camera aperture">
              <div className="blades" />
            </div>
            <small>
              {(loaded +
                Number(flat || sceneReady) +
                Number(phase === "branded" || capture)) *
                25}
              %
            </small>
          </div>
        )}
        {modal && (
          <Dialog
            project={project}
            sound={sound}
            close={() => setModal(false)}
          />
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
