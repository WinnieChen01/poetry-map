"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../page.module.css";

/** Keep the author's line breaks while fitting the longest line to its card. */
export default function FeedPoem({ caption }: { caption: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [fontSize, setFontSize] = useState(17);
  const lines = caption.split(/\r?\n/);

  useEffect(() => {
    const element = heading.current;
    if (!element) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    const fit = () => {
      const style = getComputedStyle(element);
      context.font = `${style.fontWeight} 17px ${style.fontFamily}`;
      const longest = Math.max(...caption.split(/\r?\n/).map(line => context.measureText(line).width), 1);
      const width = element.clientWidth;
      if (width) setFontSize(Math.min(17, Math.floor((width - 2) / longest * 17 * 10) / 10));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    fit();
    void document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [caption]);

  return <h2 ref={heading} className={`${styles.poemText} ${styles.feedPoem}`} style={{ fontSize }} aria-label={caption}>
    {lines.map((line, index) => <span className={styles.poemLine} key={index} aria-hidden="true">{line || "\u00a0"}</span>)}
  </h2>;
}
