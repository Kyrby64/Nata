import { motion } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  id?: string;
  eyebrow?: string;
  title: string;
  text: string;
  children?: ReactNode;
  reverse?: boolean;
  tone?: "cream" | "blush" | "white";
};

export function Section({ id, eyebrow, title, text, children, tone = "cream" }: Props) {
  const bg = tone === "blush" ? "bg-gradient-blush" : tone === "white" ? "bg-card" : "bg-gradient-cream";
  return (
    <section id={id} className={`relative overflow-hidden px-6 py-24 md:py-32 ${bg}`}>
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="mb-12 text-center"
        >
          {eyebrow && (
            <p className="mb-4 text-xs uppercase tracking-[0.4em] text-rose">{eyebrow}</p>
          )}
          <h2 className="text-balance text-4xl leading-[1.1] md:text-6xl">{title}</h2>
          <p className="mx-auto mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground md:text-lg">
            {text}
          </p>
        </motion.div>
        {children}
      </div>
    </section>
  );
}
