"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DirectoryIntro } from "@/components/directory-intro";
import { articleCategoryIcons } from "@/lib/article-icons";
import {
  ArrowRight,
  Calculator,
  Coins,
  TrendingUp,
  BarChart3,
  PieChart,
  Percent,
  Zap,
  Search,
  Clock,
  Target,
  DollarSign,
  AlertTriangle,
  Eye,
  Package,
  LucideIcon,
} from "lucide-react";
import { tools, type Tool } from "@/lib/data";
import { getToolRoute } from "@/lib/tool-routes";
import styles from "./tool-appearance.module.css";

// Icon mapping
const iconMap: Record<string, LucideIcon> = {
  Calculator,
  Coins,
  TrendingUp,
  BarChart3,
  PieChart,
  Percent,
  Zap,
  Search,
  Clock,
  Target,
  DollarSign,
  AlertTriangle,
  Eye,
  Package,
};

interface ToolCategory {
  id: string;
  label: string;
  icon: LucideIcon;
  tone: "blue" | "orange" | "green";
  items: Tool[];
}

const toolCategories: ToolCategory[] = [
  {
    id: "calculators",
    label: "计算器",
    icon: Calculator,
    tone: "blue",
    items: tools.filter((tool) => tool.category === "Calculators"),
  },
  {
    id: "contract-management",
    label: "合约管理",
    icon: TrendingUp,
    tone: "orange",
    items: tools.filter((tool) => tool.category === "Contract Management"),
  },
  {
    id: "market-data",
    label: "市场数据",
    icon: BarChart3,
    tone: "green",
    items: tools.filter((tool) => tool.category === "Market Data"),
  },
];

export default function ToolsPage() {
  const pathname = usePathname();
  const hasRestoredRef = useRef(false);

  const [activeCategory, setActiveCategory] = useState<string>(
    toolCategories[0]?.id || ""
  );

  useEffect(() => {
    if (hasRestoredRef.current) return;
    const savedCategory = localStorage.getItem("tools-active-category");
    if (savedCategory && toolCategories.find((cat) => cat.id === savedCategory)) {
      setActiveCategory(savedCategory);
    }
    const savedScrollY = sessionStorage.getItem("tools-scroll-y");
    if (savedScrollY) {
      const scrollY = parseInt(savedScrollY, 10);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            window.scrollTo({ top: scrollY, behavior: "instant" as ScrollBehavior });
            sessionStorage.removeItem("tools-scroll-y");
            hasRestoredRef.current = true;
          }, 50);
        });
      });
    } else {
      hasRestoredRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (pathname !== "/tools") return;
    let scrollTimeout: NodeJS.Timeout;
    const saveState = () => {
      try {
        sessionStorage.setItem("tools-scroll-y", window.scrollY.toString());
        localStorage.setItem("tools-active-category", activeCategory);
      } catch {}
    };
    const handleScroll = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(saveState, 300);
    };
    const handleVisibility = () => { if (document.visibilityState === "hidden") saveState(); };
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    const interval = setInterval(saveState, 2000);
    saveState();
    return () => {
      clearTimeout(scrollTimeout);
      clearInterval(interval);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
      saveState();
    };
  }, [activeCategory, pathname]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const mid = window.scrollY < 2 ? 0 : window.innerHeight / 2 + 100;
          for (const cat of toolCategories) {
            const el = document.getElementById(cat.id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (mid === 0 || (rect.top <= mid && rect.bottom >= mid)) {
              setActiveCategory(cat.id);
              break;
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleCategoryClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 80, behavior: "smooth" });
      setActiveCategory(id);
      try { localStorage.setItem("tools-active-category", id); } catch {}
      setTimeout(() => {
        try { sessionStorage.setItem("tools-scroll-y", window.scrollY.toString()); } catch {}
      }, 500);
    }
  };

  const totalTools = toolCategories.reduce((s, c) => s + c.items.length, 0);
  const availableTools = toolCategories.reduce(
    (s, c) => s + c.items.filter((t) => t.status === "Available").length, 0
  );

  return (
    <div className={styles.catalog}>
      <DirectoryIntro
        title="投资工具箱"
        icon={articleCategoryIcons.index}
        actions={<Link href="/mcp">接入 Wise Invest MCP <ArrowRight size={16} aria-hidden /></Link>}
        meta={`${toolCategories.length} 个分类 · ${totalTools} 个工具`}
        description={availableTools === totalTools ? "测算复利、仓位和交易成本，查看市场数据。" : `${availableTools} 个工具可立即使用`}
      />
      <aside className={styles.catalogNav}>
        <h2>工具分类</h2>
        <nav aria-label="工具分类">
          {toolCategories.map((category) => {
            const Icon = category.icon;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => handleCategoryClick(category.id)}
                aria-current={activeCategory === category.id ? "location" : undefined}
                className={styles.navButton}
                data-list-lift="row"
              >
                <Icon size={15} aria-hidden="true" />
                {category.label}
                <span>{category.items.length}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className={styles.catalogBody}>
        {toolCategories.map((category) => {
          const CategoryIcon = category.icon;
          return (
            <section
              key={category.id}
              id={category.id}
              className={styles.category}
              data-sample-tone={category.tone}
              aria-labelledby={`heading-${category.id}`}
            >
              <header className={styles.categoryHeader}>
                <span className={styles.sectionIcon}><CategoryIcon size={17} aria-hidden="true" /></span>
                <h2 id={`heading-${category.id}`}>{category.label}</h2>
                <small>{category.items.length} 个</small>
              </header>

              <div className={styles.cards}>
                {category.items.map((tool) => {
                  const Icon = iconMap[tool.icon] ?? Calculator;
                  const available = tool.status === "Available";
                  const details = (
                    <>
                      <span className={styles.cardIcon} data-lift-icon=""><Icon size={18} aria-hidden="true" /></span>
                      <div className={styles.cardBody}>
                        <h3>{tool.name}</h3>
                        <p>{tool.description}</p>
                        {available && tool.type === "dynamic" && (
                          <span className={styles.status} data-sample-tone="green">实时</span>
                        )}
                        {!available && (
                          <span className={styles.status} data-sample-tone="orange">即将上线</span>
                        )}
                      </div>
                    </>
                  );

                  return available ? (
                    <Link key={tool.id} href={getToolRoute(tool.id)} className={styles.card} data-list-lift="card">
                      {details}
                      <ArrowRight className={styles.cardArrow} size={15} aria-hidden="true" />
                    </Link>
                  ) : (
                    <div key={tool.id} className={styles.unavailable}>{details}</div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
