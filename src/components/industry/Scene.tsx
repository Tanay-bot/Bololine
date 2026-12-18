import type { Slug } from "./config";
import { Classroom } from "./scenes/Classroom";
import { Garage } from "./scenes/Garage";
import { Kitchen } from "./scenes/Kitchen";
import { Salon } from "./scenes/Salon";
import s from "./scene.module.css";
import { svgMarkup } from "./static-svg";

const SCENES = { restaurants: Kitchen, salons: Salon, "auto-shops": Garage, tutoring: Classroom } as const;

/**
 * The industry's illustration. Rendered to static markup on the server, so
 * its few hundred decorative nodes are never hydrated. `id` keeps SVG
 * gradient ids unique on the page; `fit` is the SVG preserveAspectRatio.
 */
export function Scene({ slug, id, fit }: { slug: Slug; id: string; fit?: string }) {
  const Art = SCENES[slug];
  return <div className={s.art} dangerouslySetInnerHTML={{ __html: svgMarkup(<Art id={id} fit={fit} />) }} />;
}
