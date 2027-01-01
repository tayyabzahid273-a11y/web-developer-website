import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { projects } from "../data/projects"; 

const ease = [0.22, 1, 0.36, 1];

// Built from the project data so every filter chip is guaranteed to match a
// real category (hand-written lists drifted out of sync and returned 0 results).
const categories = ["All", ...new Set(projects.map((p) => p.category))];

function LiquidHeart() {
  const [liked, setLiked] = useState(false);
  return (
    <button type="button" aria-label="Like this demo" aria-pressed={liked}
      onClick={(e) => { e.stopPropagation(); setLiked(!liked); }}
      className="absolute right-3 top-9 z-40 flex h-9 w-9 items-center justify-center rounded-full bg-cream-50/95 shadow-card">
      <span className="relative block h-5 w-5 overflow-hidden">
        <span className="absolute inset-0 text-lg leading-5 text-ink/30">♥</span>
        <motion.span initial={false} animate={{ clipPath: liked ? "inset(0% 0 0 0)" : "inset(100% 0 0 0)", scale: liked ? [1, 1.25, 1] : 1 }}
          transition={{ duration: 0.45, ease }} className="absolute inset-0 text-lg leading-5 text-terracotta-500">♥</motion.span>
      </span>
    </button>
  );
}

function ProjectCard({ project, onOpen }) {
  const [loaded, setLoaded] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const cardRef = useRef(null);
  // Mobile fix: only load a demo iframe when its card is near the screen,
  // so phones don't try to load all 16 demos at once.
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Skeleton hides on the iframe's real onLoad. Long fallback only, in case
  // onLoad is swallowed, so slow mobile loads aren't revealed blank.
  useEffect(() => {
    if (!nearViewport) return;
    const t = setTimeout(() => setLoaded(true), 10000);
    return () => clearTimeout(t);
  }, [nearViewport]);
  // Cloudflare Pages 308-redirects /demos/x.html -> /demos/x; use the
  // extensionless URL directly so iframes load without the redirect hop.
  const demoSrc = window.location.origin + project.demoUrl.replace(/\.html$/, "");
  return (
    <motion.article
      ref={cardRef}
      layout
      layoutId={`project-card-${project.id}`}
      initial={{ opacity: 0, scale: 0.9 }} 
      animate={{ opacity: 1, scale: 1 }} 
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.4, ease }} 
      whileHover={{ y: -8 }}
      onClick={() => onOpen(project)}
      className="group overflow-hidden rounded-[2rem] bg-cream-50 shadow-card transition-all duration-500 hover:shadow-soft border border-blush-100 sm:rounded-[2.5rem] flex flex-col w-full cursor-pointer"
    >
      <div className="relative w-full aspect-[4/3] bg-white border-b border-blush-100 overflow-hidden">
        
        {/* Browser Top Bar */}
        <div className="absolute top-0 left-0 right-0 h-6 bg-[#f1f1f1] flex items-center px-3 gap-1.5 z-20 border-b border-gray-200">
          <div className="h-2 w-2 rounded-full bg-[#ff5f56]"></div>
          <div className="h-2 w-2 rounded-full bg-[#ffbd2e]"></div>
          <div className="h-2 w-2 rounded-full bg-[#27c93f]"></div>
          <div className="ml-2 h-3 w-1/2 bg-white rounded-sm border border-gray-300 text-[6px] text-gray-400 flex items-center px-1 overflow-hidden whitespace-nowrap">
            {project.demoUrl}
          </div>
        </div>

        {/* Skeleton handoff: exact card shape, crossfade 200ms when iframe loads */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 top-6 z-0 bg-cream-50 p-4 transition-opacity duration-200 ${loaded ? "opacity-0" : "opacity-100"}`}>
          <div className="h-4 w-2/5 animate-pulse rounded-full bg-blush-100" />
          <div className="mt-3 h-3 w-4/5 animate-pulse rounded-full bg-blush-100/80" />
          <div className="mt-2 h-3 w-3/5 animate-pulse rounded-full bg-blush-100/60" />
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[0,1,2].map((i)=>(<div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-sage-100/80" />))}
          </div>
        </div>
        <div className="absolute left-0 top-6 z-[5] h-[200%] w-[200%] origin-top-left scale-50 overflow-hidden pointer-events-none">
          {nearViewport && (
            <iframe
              src={demoSrc}
              title={project.title}
              onLoad={() => setLoaded(true)}
              className={`w-full h-full border-0 transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
              scrolling="no"
              loading="lazy"
            />
          )}
        </div>
        <LiquidHeart />

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-ink/40 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100 z-30 flex items-center justify-center">
          <span className="rounded-full bg-cream-50 px-6 py-2.5 text-sm font-bold text-terracotta-600 shadow-xl transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 flex items-center gap-2">
            View Live Demo <span className="text-lg">↗</span>
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <span className="rounded-full bg-sage-100 px-2.5 py-1 text-[10px] font-semibold text-sage-700 sm:px-3 sm:py-1.5 sm:text-xs">
            {project.category}
          </span>
          <span className="text-[10px] font-medium text-ink/40 sm:text-xs">{project.duration}</span>
        </div>
        
        <h3 className="text-lg font-heading font-semibold group-hover:text-terracotta-500 transition-colors sm:text-xl">
          {project.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-ink/60 line-clamp-2 sm:text-sm flex-1">
          {project.desc}
        </p>
      </div>
    </motion.article>
  );
}

export default function Portfolio() {
  const [active, setActive] = useState("All");
  // `selectedDemo` holds the project being previewed in the modal. Derived from
  // the projects data so the modal always reflects the current dataset.
  const [selectedId, setSelectedId] = useState(null);
  const selectedDemo = projects.find((p) => p.id === selectedId) ?? null;

  const filtered = active === "All" ? projects : projects.filter((p) => p.category === active);

  return (
    <div className="bg-cream-100 min-h-screen w-full max-w-full overflow-x-hidden relative">
      
      {/* MODAL POPUP (FIXED PATH) */}
      <AnimatePresence>
        {selectedDemo && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-2 sm:p-6 backdrop-blur-sm"
          >
            <motion.div
              layoutId={`project-card-${selectedDemo.id}`}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="relative w-full max-w-6xl h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-3 bg-cream-50 border-b border-blush-100">
                <h3 className="font-heading font-semibold text-lg">{selectedDemo.title} - Live Preview</h3>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/project/${selectedDemo.id}`}
                    className="rounded-full bg-terracotta-500 px-4 py-1.5 text-xs font-semibold text-cream-50 transition-colors hover:bg-terracotta-600 sm:text-sm"
                  >
                    Project details
                  </Link>
                  <button 
                    onClick={() => setSelectedId(null)} 
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-blush-100 text-ink hover:bg-terracotta-500 hover:text-white transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
              
              <div className="flex-1 w-full bg-gray-100">
                <iframe 
                  src={window.location.origin + selectedDemo.demoUrl.replace(/\.html$/, "")} 
                  title={selectedDemo.title} 
                  className="w-full h-full border-0"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div animate={selectedDemo ? { scale: 0.92, opacity: 0.55, filter: "blur(2px)" } : { scale: 1, opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.35, ease }} className="origin-top">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blush-50 via-cream-100 to-cream-100 pb-12 pt-28 sm:pb-16 sm:pt-40">
        <div className="relative mx-auto max-w-3xl px-6 text-center z-10">
          <span className="inline-block rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-600 mb-4 sm:px-4 sm:py-1.5 sm:text-sm sm:mb-6">🌸 Handcrafted with love</span>
          <h1 className="font-heading text-3xl font-semibold leading-[1.1] sm:text-4xl md:text-5xl lg:text-6xl text-ink">
            Beautiful Websites & <br className="hidden sm:block"/> <span className="italic text-terracotta-500">Live Demos</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink/70 max-w-xl mx-auto sm:mt-6 sm:text-lg">
            Click on any card to preview the real website inside our platform.
          </p>
        </div>
      </section>

      {/* GRID SECTION */}
      <section className="bg-cream-100 pb-16 pt-4 relative z-20 sm:pb-24 w-full">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 w-full">
          
          <div className="mb-8 flex flex-wrap justify-center gap-2 bg-cream-50/80 backdrop-blur-md p-1.5 rounded-full w-fit mx-auto border border-blush-100 shadow-sm sm:mb-12 sm:gap-3 sm:p-2">
            {categories.map((c) => (
              <button key={c} onClick={() => setActive(c)}
                className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-300 sm:px-5 sm:py-2 sm:text-sm ${
                  active === c ? "text-cream-50" : "text-ink/60 hover:bg-blush-100"
                }`}
              >
                {active === c && (
                  <motion.span layoutId="portfolio-filter-pill" className="absolute inset-0 rounded-full bg-terracotta-500 shadow-soft"
                    transition={{ type: "spring", stiffness: 420, damping: 34, duration: 0.3 }} />
                )}
                <span className="relative z-10">{c}</span>
              </button>
            ))}
          </div>

          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 w-full">
            <AnimatePresence mode="popLayout">
              {filtered.map((p) => (
                <ProjectCard key={p.id} project={p} onOpen={(project) => setSelectedId(project.id)} />
              ))}
            </AnimatePresence>
          </motion.div>

        </div>
      </section>
      </motion.div>
    </div>
  );
}