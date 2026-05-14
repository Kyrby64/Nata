import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Heart, Plane, MapPin, Sparkles, Settings } from "lucide-react";
import { ImageUploader } from "@/components/ImageUploader";
import { Section } from "@/components/Section";
import { useBlocks } from "@/lib/blocks-store";
import heroBg from "@/assets/hero-bg.jpg";

export const Route = createFileRoute("/")({
  component: Index,
});

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-0 -z-10">
        <img
          src={heroBg}
          alt=""
          width={1920}
          height={1280}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/20 to-background" />
      </motion.div>

      <motion.div style={{ opacity }} className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="mb-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.5em] text-rose"
        >
          <Sparkles className="h-3 w-3" /> Para mi amoshito
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.4 }}
          className="text-balance text-5xl leading-[1.05] md:text-7xl lg:text-8xl"
        >
          Eres la mujer
          <br />
          <em className="text-rose">más maravillosa</em>
          <br />
          de mi vida.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="mx-auto mt-8 max-w-xl text-balance text-base leading-relaxed text-muted-foreground md:text-lg"
        >
          Porque aún no termina tu cumpleaños, sé que no lo digo con frecuencia, pero eres el amor de mi vida, y esto es
          un pedazo de nuestra historia.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.1 }}
          className="mt-10"
        >
          <a
            href="#bloque-0"
            className="group inline-flex items-center gap-3 rounded-full bg-foreground px-8 py-4 text-sm uppercase tracking-[0.25em] text-background shadow-elegant transition hover:scale-[1.03] hover:bg-rose"
          >
            Recorrer nuestra historia
            <Heart className="h-4 w-4 transition group-hover:scale-125" />
          </a>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.4em] text-muted-foreground"
      >
        ↓ Desliza
      </motion.div>
    </section>
  );
}

function GermanyMap() {
  return (
    <div className="relative mx-auto mt-12 flex max-w-3xl items-center justify-between gap-6 rounded-2xl border border-border bg-card/60 p-8 shadow-soft backdrop-blur md:p-12">
      <div className="flex flex-col items-center gap-2">
        <MapPin className="h-8 w-8 text-rose" />
        <p className="font-serif text-lg italic">Casa</p>
      </div>
      <div className="relative flex-1">
        <svg viewBox="0 0 200 40" className="w-full">
          <motion.path
            d="M 10 20 Q 100 -10 190 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className="text-rose"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 2, ease: "easeInOut" }}
          />
        </svg>
        <motion.div
          initial={{ left: "0%" }}
          whileInView={{ left: "100%" }}
          viewport={{ once: true }}
          transition={{ duration: 2.2, ease: "easeInOut" }}
          className="absolute top-0 -translate-x-1/2 -translate-y-1/2"
        >
          <Plane className="h-6 w-6 rotate-45 text-foreground" />
        </motion.div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <MapPin className="h-8 w-8 text-gold" />
        <p className="font-serif text-lg italic">Alemania</p>
      </div>
    </div>
  );
}

function Index() {
  const { blocks } = useBlocks();
  return (
    <main className="relative">
      <Link
        to="/admin"
        className="fixed bottom-6 right-6 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full bg-foreground/80 text-background shadow-elegant backdrop-blur transition hover:scale-110 hover:bg-rose"
        aria-label="Panel de edición"
      >
        <Settings className="h-5 w-5" />
      </Link>

      <Hero />

      {blocks.map((b, i) => (
        <Section key={b.id} id={`bloque-${i}`} eyebrow={b.eyebrow} title={b.title} text={b.text} tone={b.tone}>
          {b.showGermanyMap && <GermanyMap />}
          <div className={b.showGermanyMap ? "mt-12" : ""}>
            <ImageUploader storageKey={b.storageKey} layout={b.layout} aspect={b.aspect} />
          </div>
        </Section>
      ))}

      <footer className="relative overflow-hidden bg-foreground px-6 py-32 text-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2 }}
          className="mx-auto max-w-2xl text-center"
        >
          <Heart className="mx-auto mb-6 h-8 w-8 text-rose" />
          <h2 className="text-balance text-5xl italic leading-tight md:text-7xl">
            Te amo,
            <br />
            hoy y siempre.
          </h2>
          <p className="mt-8 text-xs uppercase tracking-[0.4em] text-background/60">— Tuyo, por toda la vida</p>
        </motion.div>
      </footer>
    </main>
  );
}
