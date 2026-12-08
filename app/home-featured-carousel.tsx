"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import styles from "./home-recent-articles.module.css";

type FeaturedArticle = {
  id: string;
  href: string;
  cover: string;
  title: string;
  summary?: string;
};

type SlidePosition = {
  index: number;
  previous: number | null;
  direction: "forward" | "backward";
};

const rotationDelay = 6000;
const nextCoverDelay = 4000;
const autoCoverWaitLimit = 900;
const manualCoverWaitLimit = 350;
const swipeThreshold = 42;

export function HomeFeaturedCarousel({ slides }: { slides: readonly FeaturedArticle[] }) {
  const [position, setPosition] = useState<SlidePosition>({ index: 0, previous: null, direction: "forward" });
  const [rotationPaused, setRotationPaused] = useState(false);
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [touching, setTouching] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [manualAnnouncement, setManualAnnouncement] = useState("");
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);
  const ignoreClickUntil = useRef(0);
  const coverLoads = useRef(new Map<string, Promise<void>>());
  const pendingChoice = useRef<{ index: number } | null>(null);
  const hasMultipleSlides = slides.length > 1;
  const autoplay = hasMultipleSlides && !rotationPaused && !reducedMotion;

  const prepareCover = useCallback((src: string, priority: "low" | "auto") => {
    const existing = coverLoads.current.get(src);
    if (existing) return existing;

    const image = new window.Image();
    image.fetchPriority = priority;
    const loaded = typeof image.decode === "function" ? undefined : new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Cover image failed to load"));
    });
    image.src = src;
    const ready = (loaded ?? image.decode()).catch(() => {
      coverLoads.current.delete(src);
    });
    coverLoads.current.set(src, ready);
    return ready;
  }, []);

  const waitForCover = useCallback(async (src: string, waitLimit: number) => {
    let timeout = 0;
    await Promise.race([
      prepareCover(src, "auto"),
      new Promise<void>(resolve => { timeout = window.setTimeout(resolve, waitLimit); }),
    ]);
    window.clearTimeout(timeout);
  }, [prepareCover]);

  useEffect(() => () => { pendingChoice.current = null; }, []);

  useEffect(() => {
    if (!hasMultipleSlides) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const checkMotion = () => {
      setReducedMotion(motion.matches);
      if (motion.matches) {
        setPosition(current => current.previous === null ? current : { ...current, previous: null });
      }
    };
    const checkVisibility = () => setPageVisible(!document.hidden);
    checkMotion();
    checkVisibility();
    motion.addEventListener("change", checkMotion);
    document.addEventListener("visibilitychange", checkVisibility);
    return () => {
      motion.removeEventListener("change", checkMotion);
      document.removeEventListener("visibilitychange", checkVisibility);
    };
  }, [hasMultipleSlides]);

  useEffect(() => {
    if (!autoplay || !pageVisible || pointerInside || focusInside || touching) return;

    const nextIndex = (position.index + 1) % slides.length;
    const nextCover = slides[nextIndex].cover;
    let cancelled = false;
    const warmUp = window.setTimeout(() => { void prepareCover(nextCover, "low"); }, nextCoverDelay);
    let timeout: number;
    const rotate = async () => {
      await waitForCover(nextCover, autoCoverWaitLimit);
      if (cancelled) return;
      if (pendingChoice.current) {
        timeout = window.setTimeout(rotate, rotationDelay);
        return;
      }

      setPosition(current => ({
        index: nextIndex,
        previous: current.index,
        direction: "forward",
      }));
    };
    timeout = window.setTimeout(rotate, rotationDelay);
    return () => {
      cancelled = true;
      window.clearTimeout(warmUp);
      window.clearTimeout(timeout);
    };
  }, [autoplay, focusInside, pageVisible, pointerInside, position.index, prepareCover, slides, touching, waitForCover]);

  async function selectSlide(index: number, direction: SlidePosition["direction"]) {
    if (index === position.index) {
      pendingChoice.current = null;
      return;
    }
    const choice = { index };
    pendingChoice.current = choice;

    await waitForCover(slides[index].cover, manualCoverWaitLimit);
    if (choice !== pendingChoice.current) return;
    pendingChoice.current = null;

    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPosition(current => ({ index, previous: animate ? current.index : null, direction }));
    setManualAnnouncement(`第 ${index + 1} 篇，共 ${slides.length} 篇，${slides[index].title}`);
  }

  function move(step: -1 | 1) {
    const from = pendingChoice.current?.index ?? position.index;
    const index = (from + step + slides.length) % slides.length;
    selectSlide(index, step > 0 ? "forward" : "backward");
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!hasMultipleSlides || event.pointerType !== "touch" || !event.isPrimary) return;
    swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    ignoreClickUntil.current = 0;
    setTouching(true);
  }

  function clearSwipe(event: PointerEvent<HTMLDivElement>) {
    if (swipeStart.current?.id !== event.pointerId) return;
    swipeStart.current = null;
    setTouching(false);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    if (!start || event.pointerId !== start.id) return;
    clearSwipe(event);

    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    if (Math.abs(horizontal) < swipeThreshold || Math.abs(horizontal) < Math.abs(vertical) * 1.25) return;

    ignoreClickUntil.current = performance.now() + 400;
    move(horizontal < 0 ? 1 : -1);
  }

  return (
    <section
      aria-labelledby="home-featured"
      aria-roledescription="轮播"
      onFocusCapture={event => setFocusInside(event.target.matches(":focus-visible") || !!event.target.closest("[data-active]"))}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusInside(false);
      }}
    >
      <header className={`${styles.sectionHeader} ${styles.featureHeader}`}>
        <h2 id="home-featured"><span data-site-tile="" data-sample-tone="blue"><BookOpen aria-hidden="true" /></span>精选阅读</h2>
        <Link href="/articles?view=all&sort=newest" prefetch={false} className={styles.moreLink}>全部文章 <ArrowRight size={15} aria-hidden="true" /></Link>
      </header>

      <span className="sr-only" role="status">{manualAnnouncement}</span>
      <div className={styles.featureFrame}>
        <div
          id="home-featured-slides"
          className={styles.featureSlides}
          data-direction={position.direction}
          onPointerEnter={event => {
            if (event.pointerType === "mouse" || event.pointerType === "pen") setPointerInside(true);
          }}
          onPointerLeave={() => setPointerInside(false)}
          onPointerDown={startSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={clearSwipe}
          onClickCapture={event => {
            if (event.detail === 0 || performance.now() >= ignoreClickUntil.current) return;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {slides.map((article, index) => {
            const active = index === position.index;
            const slideState = active ? position.previous === null ? "active" : "entering"
              : index === position.previous ? "leaving" : "inactive";
            const titleId = `home-featured-title-${article.id}`;

            return (
              <Link
                key={article.id}
                href={article.href}
                prefetch={false}
                className={styles.feature}
                aria-labelledby={titleId}
                aria-hidden={!active}
                inert={!active}
                data-active={active}
                data-slide-state={slideState}
                onAnimationEnd={event => {
                  if (event.currentTarget === event.target && slideState === "entering") {
                    setPosition(current => current.index === index ? { ...current, previous: null } : current);
                  }
                }}
              >
                {active || index === position.previous ? (
                  <Image src={article.cover} alt="" width={640} height={360} priority={index === 0} fetchPriority={index === 0 ? "high" : undefined} loading="eager" unoptimized className={styles.featureCover} />
                ) : <span aria-hidden="true" className={styles.featureCover} />}
                <div className={styles.featureContent}>
                  <h3 id={titleId}>{article.title}</h3>
                  {article.summary && <p>{article.summary}</p>}
                  <span className={styles.readLink}>阅读全文 <ArrowRight size={15} aria-hidden="true" /></span>
                </div>
              </Link>
            );
          })}
        </div>

        {hasMultipleSlides && (
          <div className={styles.featureFooter}>
            <div className={styles.featurePagination} role="group" aria-label="精选文章页码">
              {slides.map((article, index) => (
                <button
                  key={article.id}
                  type="button"
                  className={styles.featureDot}
                  aria-controls="home-featured-slides"
                  aria-current={index === position.index ? "true" : undefined}
                  aria-label={`第 ${index + 1} 篇：${article.title}`}
                  onClick={() => selectSlide(index, index > position.index ? "forward" : "backward")}
                />
              ))}
            </div>
            <div className={styles.featureControls} role="group" aria-label="精选文章播放控制">
              <button
                type="button"
                aria-controls="home-featured-slides"
                aria-label={reducedMotion ? "已关闭自动轮播" : rotationPaused ? "开始自动轮播" : "暂停自动轮播"}
                disabled={reducedMotion}
                onClick={() => setRotationPaused(paused => !paused)}
              >
                {rotationPaused || reducedMotion ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              </button>
              <button type="button" aria-controls="home-featured-slides" aria-label="上一条精选文章" onClick={() => move(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
              <button type="button" aria-controls="home-featured-slides" aria-label="下一条精选文章" onClick={() => move(1)}><ChevronRight size={16} aria-hidden="true" /></button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
