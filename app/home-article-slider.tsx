"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./home-discovery.module.css";

export function HomeArticleSlider({ children }: { children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const list = track.current;
    if (!list) return;

    const measure = () => {
      const start = list.scrollLeft < 2;
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
      setEdges(previous => previous.start === start && previous.end === end ? previous : { start, end });
    };

    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      list.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, []);

  function scroll(direction: number) {
    const list = track.current;
    const card = list?.firstElementChild;
    if (!list || !card) return;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    list.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <>
      <div className={styles.sliderControls} aria-label="浏览推荐文章" role="group">
        <button type="button" aria-controls="home-suggested-list" aria-label="向左浏览文章" disabled={edges.start} onClick={() => scroll(-1)}>
          <ChevronLeft size={17} aria-hidden="true" />
        </button>
        <button type="button" aria-controls="home-suggested-list" aria-label="向右浏览文章" disabled={edges.end} onClick={() => scroll(1)}>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>
      <ul id="home-suggested-list" ref={track} className={styles.slider}>
        {children}
      </ul>
    </>
  );
}
