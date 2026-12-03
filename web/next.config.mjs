// O navegador fala só com o próprio site (/api/...). O Next repassa essas chamadas para a API FastAPI,
// então não há CORS e a URL da API não precisa ser pública.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

/** Parâmetros que só o mapa lê (src/app/mapa/page.tsx e as visões dele). */
const PARAMS_DO_MAPA = [
  "ver", "ano", "uf", "mun", "ind", "cor", "p", "cargo", "juntar", "todos", "med", "cand", "campanha", "turno",
  "pintar", "semcargo", "lista", "ord", "porte", "quem", "fonte", "eixo", "sub",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Evita que o Next adote um package-lock.json de uma pasta acima (ex.: ~/package-lock.json) como raiz.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  experimental: { agentUpgrade: "security" },
  // O mapa saiu de / para /mapa (a página inicial virou a vitrine das perguntas). Endereços antigos do mapa, com algum
  // filtro na URL, continuam valendo: a query passa adiante sozinha e o navegador mantém o #mapa.
  async redirects() {
    return PARAMS_DO_MAPA.map((key) => ({ source: "/", has: [{ type: "query", key }], destination: "/mapa", permanent: false }));
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
