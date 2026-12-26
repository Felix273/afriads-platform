"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ReportBar } from "@/lib/report";

const CostChart = dynamic(() => import("./cost-chart").then((module) => module.CostChart), { ssr: false });

/** Fetches the chart library only when the chart is close to the screen, to save visitors' data. */
export function HomeChart({ bars }: { bars: ReportBar[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "100px" });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return <div ref={box} style={{ minHeight: bars.length * 60 }}>{near && <CostChart bars={bars} />}</div>;
}
