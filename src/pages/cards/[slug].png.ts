import { notes } from "../../lib/notes";
import { authors } from "../../lib/site";
import sharp from "sharp";
import type { APIRoute } from "astro";
export function getStaticPaths() {
  return notes.map((n) => ({ params: { slug: n.slug }, props: n }));
}
export const GET: APIRoute = async ({ props }) => {
  const safe = (s: string) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const title = [...props.title].slice(0, 28);
  const name = authors.find((a) => a.id === props.author)?.name || "HY-gc";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
 <defs><radialGradient id="glow"><stop stop-color="#164293"/><stop offset="1" stop-color="#070a11"/></radialGradient></defs>
 <rect width="1200" height="630" fill="#070a11"/><circle cx="1040" cy="315" r="475" fill="url(#glow)"/>
 ${
   props.tag === "RSS"
     ? `<g fill="none" stroke="#a6dcff" transform="translate(970 310) rotate(-42)">
 ${[45, 90, 135, 180, 225, 270].map((r) => `<path opacity="${1 - r / 330}" stroke-width="6" d="M0 -${r} A${r} ${r} 0 0 1 ${r} 0"/>`).join("")}<circle r="14" fill="white"/></g>`
     : `<g transform="translate(960 300) rotate(-12)"><rect x="-125" y="-95" width="250" height="210" rx="36" fill="#0b1529" stroke="#4572a3" stroke-width="5"/><rect x="-125" y="-115" width="250" height="210" rx="36" fill="#111e30" stroke="#99ccff" stroke-width="5"/><path d="M-62 -10H33M0 -45l35 35-35 35M60 -50v80" stroke="white" stroke-width="10" fill="none"/></g>`
 }
 <g font-family="Noto Sans CJK SC,sans-serif" fill="white"><text x="76" y="102" font-size="34">HY-gc　/　${safe(props.tag)}</text>
 ${[0, 1].map((i) => `<text x="76" y="${310 + i * 90}" font-weight="bold" font-size="54">${safe(title.slice(i * 14, i * 14 + 14).join(""))}</text>`).join("")}
 <text x="76" y="554" font-size="28" fill="#a6b4c9">${safe(name)}　 ·　${safe(props.date)}</text></g></svg>`;
  return new Response(
    new Uint8Array(await sharp(new TextEncoder().encode(svg)).png().toBuffer()),
    { headers: { "Content-Type": "image/png" } },
  );
};
