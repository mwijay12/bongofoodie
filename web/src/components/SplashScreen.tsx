'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/motion';
import Grainient from '@/components/Grainient';

const SESSION_KEY = 'bongo_splash_seen';

/**
 * Brand splash: the ember Grainient field blooms, the wordmark decodes up
 * out of its mask and a plate line draws across the width. Total time is
 * ~1.9s and it is skipped on every visit after the first within a session,
 * so it is a "welcome back" moment rather than a tax on every navigation.
 *
 * Hard rules:
 *  - never blocks input: the overlay is `pointer-events: none` while it
 *    fades and removes itself from the DOM when done
 *  - renders nothing for `prefers-reduced-motion`
 *  - renders nothing above the fold on repeat visits in the same session
 *  - a `sessionStorage` failure (private mode) simply means it shows again
 */
export default function SplashScreen() {
  const [mounted, setMounted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      seen = false;
    }
    if (seen) return;

    // Mount on the next frame rather than synchronously in the effect, so
    // the first paint is the real page and the splash never delays content.
    const enter = requestAnimationFrame(() => setMounted(true));

    // Lock scrolling for the ~1.9s the plate fills the screen. Lenis reads
    // this class, so the smooth scroll stops too.
    document.documentElement.classList.add('splash-active');

    const tl = gsap.timeline({
      onComplete: () => {
        document.documentElement.classList.remove('splash-active');
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Private mode: the splash simply shows again next time.
        }
        setLeaving(true);
        // Give the fade its own beat, then unmount for good.
        window.setTimeout(() => setMounted(false), 620);
      },
    });

    // Animate the inner words, not the masks that clip them.
    const markWords = markRef.current
      ? gsap.utils.toArray<HTMLElement>(markRef.current.querySelectorAll('.splash-word'))
      : [];

    tl.set(overlayRef.current, { autoAlpha: 1 })
      .fromTo(
        ruleRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9, ease: 'power2.inOut' },
        0,
      )
      .fromTo(
        markWords,
        { yPercent: 115, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.1, ease: 'power3.out' },
        0.18,
      )
      .fromTo(
        tagRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
        0.72,
      )
      .to({}, { duration: 0.32 })
      .to(overlayRef.current, { yPercent: -100, duration: 0.72, ease: 'power4.inOut' }, '>-0.1');

    return () => {
      cancelAnimationFrame(enter);
      tl.kill();
      document.documentElement.classList.remove('splash-active');
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      ref={overlayRef}
      className={`splash${leaving ? ' splash-leaving' : ''}`}
      aria-hidden="true"
      style={{ visibility: 'hidden' }}
    >
      <div className="splash-bg">
        <Grainient
          colors={['#16100B', '#241A12', '#B04A05', '#F26522', '#FFC24B']}
          angle={118}
          flow={0.7}
          silk={0.42}
          grainAmount={0.11}
          speed={0.55}
          bands={1}
          softness={0.9}
        />
      </div>

      <div className="splash-content">
        <div ref={markRef} className="splash-mark">
          <span className="splash-mask">
            <span className="splash-word">BONGO</span>
          </span>
          <span className="splash-mask">
            <span className="splash-word splash-word-accent">FOODIE</span>
          </span>
        </div>
        <div ref={ruleRef} className="splash-rule" />
        <p ref={tagRef} className="splash-tag">
          Ladha za Kitanzania · Dar es Salaam
        </p>
      </div>
    </div>
  );
}
