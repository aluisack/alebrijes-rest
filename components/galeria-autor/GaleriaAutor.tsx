
"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./GaleriaAutor.module.css";

const IMAGES = [
  "https://assets.codepen.io/573855/demo-raw-01.webp",
  "https://assets.codepen.io/573855/demo-raw-02.webp",
  "https://assets.codepen.io/573855/demo-raw-03.webp",
  "https://assets.codepen.io/573855/demo-raw-04.webp",
  "https://assets.codepen.io/573855/demo-raw-05.webp",
  "https://assets.codepen.io/573855/demo-raw-06.webp",
];

const SCENES = [
  {
    label: "EL SABOR DE OAXACA",
    tag: "Una experiencia entre arte y gastronomía",
    title: <>OAXACA<br />SE VIVE<br />CON LOS SENTIDOS</>,
    text: "Imagina una mesa oaxaqueña, los aromas de nuestra cocina y, frente a ti, una obra llena de color. Bienvenido a un encuentro entre tradición, sabor y creatividad.",
  },
  {
    label: "EL ARTE DEL COPAL",
    tag: "01 — Raíces y creatividad",
    title: <>CRIATURAS<br />DEL MONTE<br />SAGRADO</>,
    text: "Los alebrijes nacen de la imaginación y del trabajo artesanal. Cada figura cuenta una historia y celebra la riqueza cultural de Oaxaca.",
  },
  {
    label: "COCINA Y TRADICIÓN",
    tag: "02 — Un encuentro de sabores",
    title: <>MOLE NEGRO<br />Y MAGIA</>,
    text: "El arte también se disfruta alrededor de la mesa. Descubre la gastronomía oaxaqueña y los espacios que mantienen viva nuestra tradición.",
  },
  {
    label: "COLORES DE OAXACA",
    tag: "03 — El lenguaje del color",
    title: <>EL COLOR<br />TAMBIÉN<br />CUENTA HISTORIAS</>,
    text: "Tonos intensos, formas inesperadas y criaturas fantásticas. Una celebración visual inspirada en la naturaleza y la imaginación.",
  },
  {
    label: "UNA MESA LLENA DE MAGIA",
    tag: "04 — Arte para contemplar",
    title: <>ARTE QUE<br />TRANSFORMA<br />ESPACIOS</>,
    text: "Imagina una pintura original acompañando tu restaurante, tu hogar o ese lugar especial. Cada obra puede convertirse en parte de tu historia.",
  },
  {
    label: "ADQUIERE UNA OBRA",
    tag: "05 — Galería de autor",
    title: <>ENCUENTRA<br />TU OBRA<br />FAVORITA</>,
    text: "Explora las piezas de autor y descubre cómo adquirir una obra. El arte oaxaqueño merece llegar a nuevos espacios y nuevas personas.",
  },
];

export function GaleriaAutor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(0);


  useEffect(() => {
    const root = rootRef.current;
    const cube = cubeRef.current;

    if (!root || !cube) return;

    const faces = Array.from(root.querySelectorAll<HTMLElement>(".face"));
    const sections = Array.from(
      root.querySelectorAll<HTMLElement>(".autor-section")
    );
    const dots = Array.from(root.querySelectorAll<HTMLAnchorElement>(".scene-dot"));

    const hudPct = root.querySelector<HTMLElement>("#hud_pct");
    const progFill = root.querySelector<HTMLElement>("#prog_fill");
    const sceneName = root.querySelector<HTMLElement>("#scene_name");
    const captionNum = root.querySelector<HTMLElement>("#face_caption_num");
    const captionName = root.querySelector<HTMLElement>("#face_caption_name");
    const themeToggle = root.querySelector<HTMLButtonElement>("#theme_toggle");

    if (
      faces.length !== 6 ||
      sections.length !== 6 ||
      !hudPct ||
      !progFill ||
      !sceneName ||
      !captionNum ||
      !captionName ||
      !themeToggle
    ) return;

    const N = IMAGES.length;
    const SWAP_RADIUS = 3;
    const IMAGE_ASPECTS = [1, 1, 1, 1, 1, 1];
    const FACE_NAMES = [
  "DESCENT",
  "REBELLION",
  "MOO WALK",
  "BAD ART",
  "NO RULES",
  "SUPER",
];

    const STOPS = [
      { rx: 90, ry: 0 },
      { rx: 0, ry: 0 },
      { rx: 0, ry: -90 },
      { rx: 0, ry: -180 },
      { rx: 0, ry: -270 },
      { rx: -90, ry: -360 },
    ];

    const stopIndex = (s: number) =>
      Math.min(N - 1, Math.floor(s * (N - 1)));

    const faceAtStop = (i: number) => {
      if (i < 6) return i;
      return 1 + ((i - 2) % 4);
    };

    const imagePromises = new Map<string, Promise<HTMLImageElement>>();
    const faceImgIdx = new Array(6).fill(-1);

    let currentStop = -1;
    let lastFaceIdx = -1;
    let sectionTops: number[] = [];

    let maxScroll = 1;
    let lastScrollHeight = 0;
    let lastInnerHeight = 0;

    let tgt = 0;
    let smooth = 0;
    let velocity = 0;
    let lastNow = performance.now();

    let raf = 0;
    let anchorAnim = 0;
    let resizePending = false;
    let destroyed = false;

    const ease = 0.1;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const mqSmall = window.matchMedia("(max-width: 56.25em)");

    const isDark = () => root.dataset.theme === "dark";

    const getDarkSrc = (src: string) =>
      src.replace(/\.webp$/, "-dark.webp");

    const getActiveSrc = (index: number) =>
      isDark() ? getDarkSrc(IMAGES[index]) : IMAGES[index];

    const preloadImage = (src: string) => {
      if (imagePromises.has(src)) return imagePromises.get(src)!;

      const promise = new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.src = src;

        img.decode()
          .catch(() => undefined)
          .finally(() => resolve(img));
      });

      imagePromises.set(src, promise);
      return promise;
    };

    IMAGES.forEach((src) => {
      preloadImage(src);
      preloadImage(getDarkSrc(src));
    });

    const setFaceImage = async (
      faceIdx: number,
      imgIdx: number,
      force = false
    ) => {
      if (!force && faceIdx === faceAtStop(currentStop)) return;
      if (!force && faceImgIdx[faceIdx] === imgIdx) return;

      faceImgIdx[faceIdx] = imgIdx;

      const src = getActiveSrc(imgIdx);
      const face = faces[faceIdx];

      await preloadImage(src);

      if (destroyed || faceImgIdx[faceIdx] !== imgIdx) return;

      let img = face.querySelector<HTMLImageElement>("img");

      if (!img) {
        img = document.createElement("img");
        face.appendChild(img);
      }

      img.alt = FACE_NAMES[imgIdx] ?? "";
      img.src = src;
      img.style.objectFit =
        IMAGE_ASPECTS[imgIdx] !== 1 ? "contain" : "";
    };

    const refreshFaceImages = () => {
      const snapshot = [...faceImgIdx];
      faceImgIdx.fill(-1);

      snapshot.forEach((imgIdx, faceIdx) => {
        if (imgIdx !== -1) {
          void setFaceImage(faceIdx, imgIdx, true);
        }
      });
    };

    for (let i = 0; i < 6; i++) {
      void setFaceImage(i, i, true);
    }

    const checkImageSwaps = (position: number) => {
      const base = stopIndex(position);

      for (
        let offset = -SWAP_RADIUS;
        offset <= SWAP_RADIUS;
        offset++
      ) {
        if (offset === 0) continue;

        const sceneIndex = base + offset;
        if (sceneIndex < 0 || sceneIndex >= N) continue;

        void setFaceImage(faceAtStop(sceneIndex), sceneIndex);
      }
    };

    const easeIO = (t: number) =>
      t < 0.5
        ? 2 * t * t
        : -1 + (4 - 2 * t) * t;

    const setCubeTransform = (position: number) => {
      const t = position * (N - 1);
      const i = Math.min(Math.floor(t), N - 2);
      const f = easeIO(t - i);

      const a = STOPS[i];
      const b = STOPS[i + 1];

      const rx = a.rx + (b.rx - a.rx) * f;
      const ry = a.ry + (b.ry - a.ry) * f;

      cube.style.transform =
        `rotateX(${rx}deg) rotateY(${ry}deg)`;
    };

    const buildSectionTops = () => {
      sectionTops = sections.map(
        (section) =>
          section.getBoundingClientRect().top + window.scrollY
      );
    };

    const sectionIndexFromScroll = (y: number) => {
      const mid = y + window.innerHeight * 0.5;
      let index = 0;

      for (let i = 0; i < sectionTops.length; i++) {
        if (mid >= sectionTops[i]) index = i;
      }

      return Math.min(index, N - 1);
    };

    const updateHUD = (position: number) => {
      const percentage = Math.round(position * 100);
      const sceneIndex = sectionIndexFromScroll(window.scrollY);

      currentStop = sceneIndex;

      hudPct.textContent =
        String(percentage).padStart(3, "0") + "%";

      progFill.style.width = `${percentage}%`;

      if (sceneIndex !== lastFaceIdx) {
        lastFaceIdx = sceneIndex;

        const name = FACE_NAMES[sceneIndex] ?? "";

        sceneName.textContent = name;
        captionNum.textContent =
          String(sceneIndex + 1).padStart(2, "0");
        captionName.textContent = name;

        dots.forEach((dot, i) => {
          dot.classList.toggle("active", i === sceneIndex);
        });
      }
    };

    const applyTheme = (theme: "dark" | "light") => {
      root.dataset.theme = theme;
      refreshFaceImages();
    };

    applyTheme(mq.matches ? "dark" : "light");

    const onSystemThemeChange = (event: MediaQueryListEvent) => {
      applyTheme(event.matches ? "dark" : "light");
    };

    const onThemeClick = () => {
      applyTheme(isDark() ? "light" : "dark");
    };

    mq.addEventListener("change", onSystemThemeChange);
    themeToggle.addEventListener("click", onThemeClick);

    const resize = () => {
      const height = document.documentElement.scrollHeight;
      const viewport = window.innerHeight;

      if (
        height === lastScrollHeight &&
        viewport === lastInnerHeight
      ) return;

      lastScrollHeight = height;
      lastInnerHeight = viewport;
      maxScroll = Math.max(1, height - viewport);

      buildSectionTops();
    };

    resize();

    const onResize = () => {
      resize();
      tgt = window.scrollY / maxScroll;
      smooth = tgt;
    };

    const onScroll = () => {
      tgt = Math.max(
        0,
        Math.min(1, window.scrollY / maxScroll)
      );
    };

    const dynamicFriction = (v: number) =>
      Math.abs(v) > 200 ? 0.8 : 0.9;

    const stopAnchorAnim = () => {
      if (anchorAnim) {
        cancelAnimationFrame(anchorAnim);
        anchorAnim = 0;
      }
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();

      const linePx = 16;
      const pagePx = window.innerHeight * 0.9;

      const delta =
        event.deltaMode === 1
          ? event.deltaY * linePx
          : event.deltaMode === 2
            ? event.deltaY * pagePx
            : event.deltaY;

      if (Math.abs(delta) < 5) return;

      stopAnchorAnim();
      velocity += delta;
      velocity = Math.max(-600, Math.min(600, velocity));
    };

    const onUserInteraction = () => stopAnchorAnim();

    const easeInOutCubic = (t: number) =>
      t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const smoothScrollToY = (targetY: number, duration = 900) => {
      stopAnchorAnim();
      velocity = 0;

      const startY = window.scrollY;
      const diff = targetY - startY;
      const start = performance.now();

      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const y = startY + diff * easeInOutCubic(p);

        window.scrollTo(0, y);
        tgt = y / maxScroll;
        smooth = tgt;

        if (p < 1 && !destroyed) {
          anchorAnim = requestAnimationFrame(tick);
        } else {
          anchorAnim = 0;
        }
      };

      anchorAnim = requestAnimationFrame(tick);
    };

    const onRootClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const anchor = target.closest<HTMLAnchorElement>('a[href^="#s"]');

      if (!anchor || !root.contains(anchor)) return;

      const href = anchor.getAttribute("href");
      const section = href
        ? root.querySelector<HTMLElement>(href)
        : null;

      if (!section) return;

      event.preventDefault();

      const index = sections.indexOf(section);
      const baseY =
        index >= 0
          ? sectionTops[index]
          : section.getBoundingClientRect().top + window.scrollY;

      const isHero = href === "#s0";
      const extraOffset =
        mqSmall.matches && !isHero
          ? Math.max(0, section.offsetHeight - window.innerHeight)
          : 0;

      smoothScrollToY(Math.max(0, baseY + extraOffset));
    };

    const resizeObserver = new ResizeObserver(() => {
      if (resizePending || destroyed) return;

      resizePending = true;

      requestAnimationFrame(() => {
        if (destroyed) return;

        resize();
        tgt = window.scrollY / maxScroll;
        smooth = tgt;
        resizePending = false;
      });
    });

    resizeObserver.observe(root);

    const revealEls = Array.from(
      root.querySelectorAll<HTMLElement>(
        "h1, h2, p, .autor-tag, .autor-cta"
      )
    );

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    revealEls.forEach((element) => revealObserver.observe(element));

    const frame = (now: number) => {
      if (destroyed) return;

      raf = requestAnimationFrame(frame);

      if (document.hidden) {
        lastNow = now;
        return;
      }

      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      velocity *= Math.pow(dynamicFriction(velocity), dt * 60);

      if (Math.abs(velocity) < 0.01) velocity = 0;

      if (Math.abs(velocity) > 0.2) {
        const next = Math.max(
          0,
          Math.min(window.scrollY + velocity * ease, maxScroll)
        );

        window.scrollTo(0, next);
        tgt = next / maxScroll;
      }

      smooth += (tgt - smooth) * (1 - Math.exp(-dt * 8));
      smooth = Math.max(0, Math.min(1, smooth));

      updateHUD(smooth);
      checkImageSwaps(smooth);
      setCubeTransform(smooth);
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onUserInteraction, { passive: true });
    window.addEventListener("mousedown", onUserInteraction);
    window.addEventListener("keydown", onUserInteraction);
    root.addEventListener("click", onRootClick);

    raf = requestAnimationFrame(frame);

    return () => {
      destroyed = true;

      cancelAnimationFrame(raf);
      stopAnchorAnim();

      resizeObserver.disconnect();
      revealObserver.disconnect();

      mq.removeEventListener("change", onSystemThemeChange);
      themeToggle.removeEventListener("click", onThemeClick);

      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onUserInteraction);
      window.removeEventListener("mousedown", onUserInteraction);
      window.removeEventListener("keydown", onUserInteraction);

      root.removeEventListener("click", onRootClick);
    };
  }, []);


  return (
    <main
      ref={rootRef}
      className={styles.gallery}
      data-theme={theme}
    >
      <div className={styles.scene}>
        <div className={styles.cube} ref={cubeRef}>
          {IMAGES.map((src, index) => (
            <div
              key={src}
              className={styles.face}
              data-face={["top", "front", "right", "back", "left", "bottom"][index]}
            >
              <img src={src} alt={`Obra de la galería ${index + 1}`} />
            </div>
          ))}
        </div>
      </div>

      <header className={styles.hud}>
        <div>{String(progress).padStart(3, "0")}%</div>
        <div className={styles.progress}>
          <span style={{ width: `${progress}%` }} />
        </div>
        <small>{SCENES[active].label}</small>
      </header>

      <nav className={styles.dots} aria-label="Escenas de la galería">
        {SCENES.map((scene, index) => (
          <a
            key={scene.label}
            href={`#autor-${index}`}
            className={active === index ? styles.activeDot : ""}
            aria-label={`Ir a ${scene.label}`}
          />
        ))}
      </nav>

      <button
        className={styles.themeToggle}
        onClick={() =>
          setTheme((current) =>
            current === "dark" ? "light" : "dark"
          )
        }
        aria-label="Cambiar tema"
      >
        {theme === "dark" ? "☼" : "☾"}
      </button>

      <div className={styles.caption}>
        <span>{String(active + 1).padStart(2, "0")}</span>
        {SCENES[active].label}
      </div>

      <div className={styles.sections}>
        {SCENES.map((scene, index) => (
          <section
            id={`autor-${index}`}
            className={styles.section}
            key={scene.label}
          >
            <article className={styles.card}>
              <p className={styles.tag}>{scene.tag}</p>
              <h1>{scene.title}</h1>
              <p className={styles.bodyText}>{scene.text}</p>

              <div className={styles.actions}>
                {index > 0 && (
                  <a href={`#autor-${index - 1}`} className={styles.back}>
                    Regresar
                  </a>
                )}

                {index < SCENES.length - 1 ? (
                  <a href={`#autor-${index + 1}`} className={styles.next}>
                    Descubrir más →
                  </a>
                ) : (
                  <a href="/galeria" className={styles.next}>
                    Explorar las piezas →
                  </a>
                )}
              </div>
            </article>
          </section>
        ))}
      </div>

      <a href="/" className={styles.home}>
        ALEBRIJES<span>.REST</span>
      </a>
    </main>
  );
}
