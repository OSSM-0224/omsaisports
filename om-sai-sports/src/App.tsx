import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Hero from "./features/hero/Hero";
import UnderConstruction from "./sections/UnderConstruction";
import Footer from "./sections/Footer";
import Admin from "./features/admin/Admin";
import DesignDetail from "./features/design/DesignDetail";

const DesignShowcase = lazy(() => import("./components/DesignShowcase"));

function RouteFallback({ label }: { label: string }) {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#0b0b0b", color: "#f4f1ea" }}>
      {label}
    </div>
  );
}

function ShowcasePage() {
  return (
    <Suspense fallback={<RouteFallback label="Loading 3D designs…" />}>
      <DesignShowcase />
    </Suspense>
  );
}

function Home() {
  const { search } = useLocation();
  if (new URLSearchParams(search).get("mode") === "designs") return <ShowcasePage />;
  return <><Navbar /><main><Hero /><UnderConstruction /></main><Footer /></>;
}

function HashScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const targetId = hash.slice(1);
    let frame = 0;
    let cancelled = false;
    const scroll = () => {
      if (cancelled) return;
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (frame++ < 90) {
        requestAnimationFrame(scroll);
      }
    };
    const timer = window.setTimeout(scroll, 60);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <HashScroll />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/designs" element={<ShowcasePage />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/design/:id" element={<DesignDetail />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}
