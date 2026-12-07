"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { Container } from "./ui/Container";

const EASE = [0.22, 1, 0.36, 1] as const;

// Chromatic aberration snap — timeline: appear → hold blurred → snap clear
const ANIM_DURATION = 0.82;
const ANIM_TIMES = [0, 0.38, 0.85, 1]; // spend 47% holding the blurred state
const ABERRATION_PX = 7;
const HEADLINE_LINES = ["Love", "building."] as const;

type HeroOrb = {
  className: string;
  background: string;
  boxShadow: string;
  opacity: number;
  start: {
    x: number;
    y: number;
  };
  velocity: {
    x: number;
    y: number;
  };
};

const HERO_ORBS: HeroOrb[] = [
  {
    className: "h-72 w-72 sm:h-[24rem] sm:w-[24rem]",
    background:
      "radial-gradient(circle at 34% 30%, rgba(255, 255, 255, 0.86) 0 8%, rgba(255, 141, 135, 0.74) 20%, rgba(255, 90, 87, 0.44) 46%, rgba(255, 141, 135, 0.08) 72%, transparent 100%)",
    boxShadow:
      "0 0 90px rgba(255, 141, 135, 0.42), 0 0 180px rgba(255, 90, 87, 0.22)",
    opacity: 0.72,
    start: {
      x: 50,
      y: 22,
    },
    velocity: {
      x: 22,
      y: 16,
    },
  },
  {
    className: "h-40 w-40 rounded-[2rem] sm:h-56 sm:w-56",
    background:
      "radial-gradient(circle at 36% 32%, rgba(255, 255, 255, 0.72) 0 8%, rgba(255, 215, 9, 0.7) 22%, rgba(255, 215, 9, 0.34) 48%, rgba(255, 215, 9, 0.08) 74%, transparent 100%)",
    boxShadow:
      "0 0 80px rgba(255, 215, 9, 0.32), 0 0 150px rgba(255, 141, 135, 0.12)",
    opacity: 0.62,
    start: {
      x: 18,
      y: 78,
    },
    velocity: {
      x: 28,
      y: -18,
    },
  },
  {
    className: "h-48 w-48 rounded-[2.5rem] sm:h-72 sm:w-72",
    background:
      "radial-gradient(circle at 42% 34%, rgba(255, 255, 255, 0.78) 0 8%, rgba(142, 148, 255, 0.72) 22%, rgba(142, 148, 255, 0.38) 48%, rgba(142, 148, 255, 0.08) 74%, transparent 100%)",
    boxShadow:
      "0 0 90px rgba(142, 148, 255, 0.38), 0 0 170px rgba(142, 148, 255, 0.18)",
    opacity: 0.68,
    start: {
      x: 82,
      y: 38,
    },
    velocity: {
      x: -24,
      y: 20,
    },
  },
  {
    className: "h-28 w-28 rounded-full sm:h-44 sm:w-44",
    background:
      "radial-gradient(circle at 40% 35%, rgba(255, 255, 255, 0.76) 0 8%, rgba(255, 113, 107, 0.66) 24%, rgba(255, 113, 107, 0.28) 52%, rgba(255, 113, 107, 0.08) 78%, transparent 100%)",
    boxShadow:
      "0 0 70px rgba(255, 113, 107, 0.34), 0 0 140px rgba(255, 113, 107, 0.16)",
    opacity: 0.58,
    start: {
      x: 60,
      y: 66,
    },
    velocity: {
      x: -30,
      y: -14,
    },
  },
];

const PARTICLE_VEIL_STYLE = {
  backgroundImage: [
    "radial-gradient(circle at 12% 30%, rgba(255, 141, 135, 0.42) 0 1px, transparent 2px)",
    "radial-gradient(circle at 28% 68%, rgba(255, 215, 9, 0.32) 0 1px, transparent 2px)",
    "radial-gradient(circle at 48% 24%, rgba(142, 148, 255, 0.34) 0 1px, transparent 2px)",
    "radial-gradient(circle at 68% 58%, rgba(255, 141, 135, 0.3) 0 1.5px, transparent 3px)",
    "radial-gradient(circle at 86% 32%, rgba(142, 148, 255, 0.32) 0 1px, transparent 2px)",
  ].join(", "),
  maskImage:
    "linear-gradient(180deg, transparent 0%, black 18%, black 78%, transparent 100%)",
  WebkitMaskImage:
    "linear-gradient(180deg, transparent 0%, black 18%, black 78%, transparent 100%)",
} satisfies CSSProperties;

function entry(delay: number, reduceMotion: boolean | null) {
  if (reduceMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      transition: { duration: 0.3, delay },
    };
  }
  return {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay, ease: EASE },
  };
}

function HeroAtmosphere({
  reduceMotion,
}: {
  reduceMotion: boolean | null;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const orbRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }

    const stageElement = stageRef.current;
    const orbElements = orbRefs.current;

    if (!stageElement || orbElements.length === 0) {
      return;
    }

    const bodies = HERO_ORBS.map((orb, index) => {
      const element = orbElements[index];
      const width = element?.offsetWidth ?? 0;
      const height = element?.offsetHeight ?? 0;

      return {
        element,
        x: 0,
        y: 0,
        vx: orb.velocity.x,
        vy: orb.velocity.y,
        radius: Math.max(Math.min(width, height) * 0.34, 42),
      };
    }).filter((body) => body.element);

    let frame = 0;
    let previousTime = performance.now();

    function placeBodies() {
      const width = stageElement!.clientWidth;
      const height = stageElement!.clientHeight;

      bodies.forEach((body, index) => {
        const orb = HERO_ORBS[index];
        body.x = (width * orb.start.x) / 100;
        body.y = (height * orb.start.y) / 100;
      });
    }

    function renderBodies() {
      bodies.forEach((body) => {
        body.element?.style.setProperty("left", "0");
        body.element?.style.setProperty("top", "0");
        body.element?.style.setProperty(
          "transform",
          `translate3d(${body.x}px, ${body.y}px, 0) translate(-50%, -50%)`,
        );
      });
    }

    function resolveBounds(width: number, height: number) {
      bodies.forEach((body) => {
        if (body.x < body.radius) {
          body.x = body.radius;
          body.vx = Math.abs(body.vx);
        } else if (body.x > width - body.radius) {
          body.x = width - body.radius;
          body.vx = -Math.abs(body.vx);
        }

        if (body.y < body.radius) {
          body.y = body.radius;
          body.vy = Math.abs(body.vy);
        } else if (body.y > height - body.radius) {
          body.y = height - body.radius;
          body.vy = -Math.abs(body.vy);
        }
      });
    }

    function resolveOrbCollisions() {
      for (let i = 0; i < bodies.length; i += 1) {
        for (let j = i + 1; j < bodies.length; j += 1) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || 1;
          const minDistance = a.radius + b.radius;

          if (distance >= minDistance) {
            continue;
          }

          const nx = dx / distance;
          const ny = dy / distance;
          const overlap = minDistance - distance;
          const halfOverlap = overlap / 2;
          const relativeVelocityX = b.vx - a.vx;
          const relativeVelocityY = b.vy - a.vy;
          const velocityAlongNormal =
            relativeVelocityX * nx + relativeVelocityY * ny;

          a.x -= nx * halfOverlap;
          a.y -= ny * halfOverlap;
          b.x += nx * halfOverlap;
          b.y += ny * halfOverlap;

          if (velocityAlongNormal > 0) {
            continue;
          }

          a.vx += velocityAlongNormal * nx;
          a.vy += velocityAlongNormal * ny;
          b.vx -= velocityAlongNormal * nx;
          b.vy -= velocityAlongNormal * ny;
        }
      }
    }

    function tick(time: number) {
      const width = stageElement!.clientWidth;
      const height = stageElement!.clientHeight;
      const delta = Math.min((time - previousTime) / 1000, 0.05);

      previousTime = time;

      bodies.forEach((body) => {
        body.x += body.vx * delta;
        body.y += body.vy * delta;
      });

      resolveBounds(width, height);
      resolveOrbCollisions();
      resolveBounds(width, height);
      renderBodies();

      frame = requestAnimationFrame(tick);
    }

    const resizeObserver = new ResizeObserver(() => {
      placeBodies();
      renderBodies();
    });

    placeBodies();
    renderBodies();
    resizeObserver.observe(stageElement);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
    };
  }, [reduceMotion]);

  return (
    <div
      aria-hidden
      ref={stageRef}
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(circle_at_50%_6%,rgba(255,255,255,0.34),transparent_45%)] opacity-60 mix-blend-soft-light" />
      {HERO_ORBS.map((orb, index) => (
        <div
          key={orb.className}
          ref={(element) => {
            orbRefs.current[index] = element;
          }}
          className={`absolute rounded-full blur-xl will-change-transform ${orb.className}`}
          style={{
            background: orb.background,
            boxShadow: orb.boxShadow,
            left: `${orb.start.x}%`,
            opacity: orb.opacity,
            top: `${orb.start.y}%`,
            transform: "translate(-50%, -50%)",
          }}
        />
      ))}
      <motion.div
        className="absolute inset-0 opacity-70"
        style={PARTICLE_VEIL_STYLE}
        animate={reduceMotion ? undefined : { opacity: [0.48, 0.74, 0.54] }}
        transition={
          reduceMotion
            ? undefined
            : {
                duration: 14,
                ease: "easeInOut",
                repeat: Infinity,
                repeatType: "mirror",
              }
        }
      />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[var(--page-bg)] to-transparent" />
    </div>
  );
}

export function Hero() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="top"
      className="relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden py-28 sm:py-32"
    >
      <HeroAtmosphere reduceMotion={reduceMotion} />

      <Container className="relative z-20 max-w-7xl text-center">
        {/* Name */}
        <motion.p
          {...entry(0, reduceMotion)}
          className="mx-auto inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-pill)] px-4 py-2 font-display text-[0.68rem] font-bold uppercase tracking-normal text-[var(--primary)] shadow-[0_20px_60px_var(--shadow-warm)] backdrop-blur-2xl"
        >
          Dev Deepak
        </motion.p>

        {/* Headline — chromatic aberration snap */}
        <h1 className="mx-auto mt-8 max-w-5xl font-display text-[4rem] font-black leading-[0.86] tracking-normal text-[var(--page-text)] sm:text-[5.75rem] md:text-[7.5rem] lg:text-[9rem]">
          {HEADLINE_LINES.map((line, i) => {
            const isAccentLine = line === "building.";

            if (reduceMotion) {
              return (
                <motion.div
                  key={line}
                  className={isAccentLine ? "italic text-[var(--primary)]" : undefined}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 0.05 + i * 0.08 }}
                >
                  {line}
                </motion.div>
              );
            }

            const delay = 0.05 + i * 0.09;

            return (
              <div key={line} className="relative">
                {/* Main text — in flow (gives parent its height), snaps to sharp */}
                <motion.span
                  className={`relative z-[1] block ${isAccentLine ? "italic text-[var(--primary)]" : ""}`}
                  initial={{ opacity: 0, filter: "blur(20px)" }}
                  animate={{
                    opacity: [0, 0.65, 0.65, 1],
                    filter: [
                      "blur(20px)",
                      "blur(14px)",
                      "blur(14px)",
                      "blur(0px)",
                    ],
                  }}
                  transition={{
                    duration: ANIM_DURATION,
                    times: ANIM_TIMES,
                    ease: ["easeOut", "linear", EASE],
                    delay,
                  }}
                >
                  {line}
                </motion.span>

                {/* Red channel — offset left, vanishes on snap */}
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 block select-none"
                  style={{ color: "var(--hero-glitch-red)" }}
                  initial={{ opacity: 0, filter: "blur(4px)" }}
                  animate={{
                    opacity: [0, 0.5, 0.5, 0],
                    x: [-ABERRATION_PX, -ABERRATION_PX, -ABERRATION_PX, 0],
                    filter: ["blur(4px)", "blur(3px)", "blur(3px)", "blur(0px)"],
                  }}
                  transition={{
                    duration: ANIM_DURATION,
                    times: ANIM_TIMES,
                    ease: ["easeOut", "linear", EASE],
                    delay,
                  }}
                >
                  {line}
                </motion.span>

                {/* Electric blue channel — offset right, vanishes on snap */}
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 block select-none"
                  style={{ color: "var(--hero-glitch-blue)" }}
                  initial={{ opacity: 0, filter: "blur(4px)" }}
                  animate={{
                    opacity: [0, 0.45, 0.45, 0],
                    x: [ABERRATION_PX, ABERRATION_PX, ABERRATION_PX, 0],
                    filter: ["blur(4px)", "blur(3px)", "blur(3px)", "blur(0px)"],
                  }}
                  transition={{
                    duration: ANIM_DURATION,
                    times: ANIM_TIMES,
                    ease: ["easeOut", "linear", EASE],
                    delay,
                  }}
                >
                  {line}
                </motion.span>
              </div>
            );
          })}
        </h1>

        {/* Subline — appears after the snap resolves */}
        <motion.p
          {...entry(0.88, reduceMotion)}
          className="mx-auto mt-9 max-w-xl text-[1.03rem] font-medium leading-relaxed text-[var(--page-text-muted)] sm:text-[1.2rem]"
        >
          Product at Engine by Starling. Previously at Apple, Octopus Energy, Starling Bank, Episode 1 Ventures.
        </motion.p>
      </Container>
    </section>
  );
}
