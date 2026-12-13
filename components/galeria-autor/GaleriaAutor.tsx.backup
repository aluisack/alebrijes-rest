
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

const STOPS = [
  { rx: 90, ry: 0 },
  { rx: 0, ry: 0 },
  { rx: 0, ry: -90 },
  { rx: 0, ry: -180 },
  { rx: 0, ry: -270 },
  { rx: -90, ry: -360 },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function GaleriaAutor() {
  const rootRef = useRef<HTMLElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);

  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const cube = cubeRef.current;

    if (!root || !cube) return;

    const sections = Array.from(
      root.querySelectorAll<HTMLElement>(`.${styles.section}`)
    );

    if (!sections.length) return;

    let target = 0;
    let current = 0;
    let raf = 0;
    let destroyed = false;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const getProgress = () => {
      const maxScroll = Math.max(
        1,
        root.scrollHeight - window.innerHeight
      );

      return clamp(
        -root.getBoundingClientRect().top / maxScroll,
        0,
        1
      );
    };

    const updateActiveScene = () => {
      const reference = window.innerHeight * 0.5;
      let nextActive = 0;

      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= reference) {
          nextActive = index;
        }
      });

      setActive((previous) =>
        previous === nextActive ? previous : nextActive
      );
    };

    const updateCube = (position: number) => {
      const total = STOPS.length - 1;
      const value = position * total;

      const index = Math.min(Math.floor(value), total - 1);
      const fraction = value - index;

      const eased =
        fraction < 0.5
          ? 2 * fraction * fraction
          : 1 - Math.pow(-2 * fraction + 2, 2) / 2;

      const from = STOPS[index];
      const to = STOPS[index + 1];

      const rx = from.rx + (to.rx - from.rx) * eased;
      const ry = from.ry + (to.ry - from.ry) * eased;

      cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    };

    const render = () => {
      if (destroyed) return;

      const difference = target - current;

      if (reducedMotion.matches) {
        current = target;
      } else {
        current += difference * 0.13;
      }

      if (Math.abs(difference) < 0.0005) {
        current = target;
      }

      updateCube(current);

      const percentage = Math.round(current * 100);

      setProgress((previous) =>
        previous === percentage ? previous : percentage
      );

      if (Math.abs(target - current) > 0.0005) {
        raf = requestAnimationFrame(render);
      } else {
        raf = 0;
      }
    };

    const scheduleUpdate = () => {
      target = getProgress();
      updateActiveScene();

      if (!raf) {
        raf = requestAnimationFrame(render);
      }
    };

    const revealElements = Array.from(
      root.querySelectorAll<HTMLElement>(
        `.${styles.card}, .${styles.tag}, .${styles.bodyText}`
      )
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(styles.visible);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealElements.forEach((element) => {
      element.classList.add(styles.revealTarget);
      observer.observe(element);
    });

    window.addEventListener("scroll", scheduleUpdate, {
      passive: true,
    });

    window.addEventListener("resize", scheduleUpdate);

    scheduleUpdate();

    return () => {
      destroyed = true;

      if (raf) cancelAnimationFrame(raf);

      observer.disconnect();

      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  return (
    <main
      ref={rootRef}
      className={styles.gallery}
      data-theme={theme}
    >
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.cube} ref={cubeRef}>
          {IMAGES.map((src, index) => (
            <div
              key={src}
              className={styles.face}
              data-face={[
                "top",
                "front",
                "right",
                "back",
                "left",
                "bottom",
              ][index]}
            >
              <img
                src={src}
                alt=""
                loading={index === 0 ? "eager" : "lazy"}
              />
            </div>
          ))}
        </div>
      </div>

      <header className={styles.hud}>
        <div aria-live="off">
          {String(progress).padStart(3, "0")}%
        </div>

        <div
          className={styles.progress}
          role="progressbar"
          aria-label="Progreso de la galería"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>

        <small>{SCENES[active].label}</small>
      </header>

      <nav
        className={styles.dots}
        aria-label="Navegación de escenas"
      >
        {SCENES.map((scene, index) => (
          <a
            key={scene.label}
            href={`#autor-${index}`}
            className={
              active === index ? styles.activeDot : ""
            }
            aria-label={`Ir a ${scene.label}`}
            aria-current={active === index ? "step" : undefined}
          />
        ))}
      </nav>

      <button
        type="button"
        className={styles.themeToggle}
        onClick={() =>
          setTheme((current) =>
            current === "dark" ? "light" : "dark"
          )
        }
        aria-label={
          theme === "dark"
            ? "Activar tema claro"
            : "Activar tema oscuro"
        }
      >
        {theme === "dark" ? "☼" : "◐"}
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

              <p className={styles.bodyText}>
                {scene.text}
              </p>

              <div className={styles.actions}>
                {index > 0 && (
                  <a
                    href={`#autor-${index - 1}`}
                    className={styles.back}
                  >
                    Regresar
                  </a>
                )}

                {index < SCENES.length - 1 ? (
                  <a
                    href={`#autor-${index + 1}`}
                    className={styles.next}
                  >
                    Descubrir más →
                  </a>
                ) : (
                  <a href="/" className={styles.next}>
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
