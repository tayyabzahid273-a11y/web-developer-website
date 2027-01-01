import { useState, useEffect } from "react";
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
  // Card previews are static screenshots of each demo, not live iframes:
  // iframe previews rendered as a grey broken-file box on mobile Chrome.
  // The live demo opens full-page in a new tab on tap.
  const thumbSrc = project.demoUrl.replace("/demos/", "/demo-thumbs/").replace(/\.html$/, ".svg");
  return (
    <motion.article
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

        <img
          src={thumbSrc}
          alt={`${project.title} preview`}
          loading="lazy"
          className="absolute inset-0 top-6 h-[calc(100%-1.5rem)] w-full object-cover object-top"
        />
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
        <Link to={`/project/${project.id}`} onClick={(e) => e.stopPropagation()}
          className="mt-3 inline-flex w-fit rounded-full bg-terracotta-500 px-4 py-1.5 text-xs font-semibold text-cream-50 transition-colors hover:bg-terracotta-600">
          Project details
        </Link>
      </div>
    </motion.article>
  );
}

// Same-page overlay, like tapping a saved video on Instagram: the demo
// opens full-screen over the portfolio, no new page or tab.
// The old modal iframe pointed at /demos/<name>.html, which 308-redirects
// to the extensionless URL; mobile Chrome rendered that as a grey
// broken-file box. Instead we fetch the demo HTML and render it via
// srcDoc with a <base> tag, so there is no iframe navigation at all.
function DemoOverlay({ project, onClose }) {
  const [srcDoc, setSrcDoc] = useState(null);
  const [failed, setFailed] = useState(false);
  const demoPath = project.demoUrl.replace(/\.html$/, "");

  useEffect(() => {
    let alive = true;
    fetch(demoPath)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
      .then((html) => {
        if (!alive) return;
        const withBase = html.replace(/<head([^>]*)>/i, `<head$1><base href="/demos/">`);
        setSrcDoc(withBase);
      })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [demoPath]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    const onPop = () => onClose();
    window.addEventListener("keydown", onKey);
    window.history.pushState({ demoOverlay: project.id }, "");
    window.addEventListener("popstate", onPop);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  }, [project.id, onClose]);

  const close = () => {
    if (window.history.state?.demoOverlay === project.id) window.history.back();
    else onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
      transition={{ duration: 0.35, ease }}
      className="fixed inset-0 z-[100] flex flex-col bg-cream-50"
      role="dialog" aria-modal="true" aria-label={`${project.title} live demo`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-blush-100 bg-cream-50 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-heading text-base font-semibold text-ink sm:text-lg">{project.title}</p>
          <p className="text-[11px] text-ink/50 sm:text-xs">Live demo — isi page par</p>
        </div>
        <button type="button" onClick={close} aria-label="Close demo"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush-100 text-xl leading-none text-ink transition-colors hover:bg-blush-200">
          ×
        </button>
      </div>
      <div className="relative flex-1 bg-white">
        {srcDoc ? (
          <iframe title={`${project.title} demo`} srcDoc={srcDoc}
            className="absolute inset-0 h-full w-full border-0" />
        ) : failed ? (
          <iframe title={`${project.title} demo`} src={demoPath}
            className="absolute inset-0 h-full w-full border-0" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-ink/50">
            Demo load ho raha hai…
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function Portfolio() {
  const [active, setActive] = useState("All");
  const [openProject, setOpenProject] = useState(null);
  const openDemo = (project) => setOpenProject(project);

  const filtered = active === "All" ? projects : projects.filter((p) => p.category === active);

  return (
    <div className="bg-cream-100 min-h-screen w-full max-w-full overflow-x-hidden relative">
      

      <motion.div className="origin-top">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blush-50 via-cream-100 to-cream-100 pb-12 pt-28 sm:pb-16 sm:pt-40">
        <div className="relative mx-auto max-w-3xl px-6 text-center z-10">
          <span className="inline-block rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-600 mb-4 sm:px-4 sm:py-1.5 sm:text-sm sm:mb-6">🌸 Handcrafted with love</span>
          <h1 className="font-heading text-3xl font-semibold leading-[1.1] sm:text-4xl md:text-5xl lg:text-6xl text-ink">
            Beautiful Websites & <br className="hidden sm:block"/> <span className="italic text-terracotta-500">Live Demos</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink/70 max-w-xl mx-auto sm:mt-6 sm:text-lg">
            Tap any card — demo isi page par khulega.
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
                <ProjectCard key={p.id} project={p} onOpen={openDemo} />
              ))}
            </AnimatePresence>
          </motion.div>

        </div>
      </section>
      </motion.div>

      <AnimatePresence>
        {openProject && (
          <DemoOverlay key={openProject.id} project={openProject}
            onClose={() => setOpenProject(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}