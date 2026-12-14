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
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
gsap.registerPlugin(ScrollTrigger);
const Scene = lazy(() => import("./Scene"));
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
function CameraGallery({ index, sound }: { index: number; sound: boolean }) {
  const screen = useRef<HTMLDivElement>(null);
  const current = cameraClips[index];
  useEffect(() => {
    const video = screen.current!.querySelectorAll("video")[index];
    if (!reduced) {
      video.play().catch(() => {
        if (!video.muted && video.isConnected && !video.inert) {
          video.muted = true;
          void video.play().catch(() => {});
        }
      });
    }
    return () => video.pause();
  }, [index]);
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
      <div className="cameraBody">
        <div className="cameraScreen" ref={screen}>
          <div className="cameraStrip">
            {cameraClips.map((clip, i) => (
              <video
                key={clip.videoUrl}
                aria-label={clip.title}
                inert={index !== i}
                src={clip.videoUrl}
                poster={clip.posterUrl}
                preload="metadata"
                muted={!sound || i !== index}
                loop
                playsInline
                controls={index === i}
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
  const [loaded, setLoaded] = useState(0);
  useEffect(() => {
    if (flat) return;
    const poster = new Image();
    poster.src = services[0].posterUrl;
    for (const asset of [
      document.fonts.load('500 36px "Space Grotesk Variable"'),
      document.fonts.load('400 14px "Inter Variable"'),
      poster.decode(),
    ]) {
      asset.catch(() => {}).then(() => setLoaded((n) => n + 1));
    }
  }, [flat]);
  const [sceneReady, setSceneReady] = useState(false);
  const [capture, setShown] = useState(false);
  const [showText, setShowText] = useState(false);
  const [skip, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    let disposed = false;
    let timer = 0,
      textTimer = 0;
    Promise.all(
      ["/mark.png", "/wordmark.png", "/aperture.jpg"].map((src) => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }),
    ).then(
      () => {
        if (disposed) return;
        textTimer = window.setTimeout(() => setShowText(true), 500);
        timer = window.setTimeout(() => setShown(true), 1000);
      },
      () => {
        if (!disposed) setReady(true);
      },
    );
    const limit = window.setTimeout(() => setReady(true), 5500);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clearTimeout(textTimer);
      clearTimeout(limit);
    };
  }, []);

  const ready =
    skip || (finished && (flat || sceneReady)) || (capture && reduced);
  const [full, setFull] = useState(false);
  const lenis = useRef<Lenis | null>(null);
  const service = services[active - 1];
  const project = projects[active - services.length - 1];
  const inCamera = active >= cameraChapter && active < end;
  const dots = project ? projects : services;
  const offset = project ? services.length : 0;
  const go = (n: number) => {
    setReady(true);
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
    const tick = (t: number) => l?.raf(t * 1000);
    gsap.ticker.add(tick);
    l?.on("scroll", ScrollTrigger.update);
    let previous = -1;
    let height = document.documentElement.clientHeight;
    function resize() {
      const next = document.documentElement.clientHeight;
      if (next === height) return;
      const position = scrollY / height;
      height = next;
      l?.resize();
      if (l) l.scrollTo(position * next, { immediate: true });
      else window.scrollTo(0, position * next);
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
      const s = Math.min(end, scrollY / document.documentElement.clientHeight);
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
      if (s > 0.01) setReady(true);
    };
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: update,
      onRefresh: update,
    });
    update();
    const fs = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", snap);
      clearTimeout(settle);
      trigger.kill();
      gsap.ticker.remove(tick);
      l?.destroy();
      document.removeEventListener("fullscreenchange", fs);
    };
  }, []);
  useEffect(() => {
    if (modal) {
      lenis.current?.stop();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      lenis.current?.start();
    }
  }, [modal]);
  const fail = () => {
    setFlat(true);
  };
  const accent = project?.accentColor || "#93c9e7";
  return (
    <div style={{ height: (end + 1) * 100 + "dvh" }}>
      <main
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
              if (e.animationName === "openLens") setFinished(true);
            }}
          >
            {!capture && (
              <div
                className="introBrand"
                role="img"
                aria-label="Multimedia — A World of Creativity"
              >
                <div className="introMark" />
                {showText && <div className="introText" />}
              </div>
            )}
            <div className="lensPhoto" role="img" aria-label="Camera aperture">
              <div className="blades" />
            </div>
            <small>{flat || sceneReady ? 100 : loaded * 25}%</small>
            <button onClick={() => setReady(true)}>Skip intro</button>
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
