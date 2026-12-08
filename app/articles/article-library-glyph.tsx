import Image from "next/image";
import styles from "./article-library.module.css";

export function ArticleLibraryGlyph({ src, size }: { src: string; size?: "page" }) {
  return (
    <span className={styles.libraryGlyph} data-size={size} aria-hidden="true">
      <Image src={src} alt="" width={44} height={44} unoptimized />
    </span>
  );
}
