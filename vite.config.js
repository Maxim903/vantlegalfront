import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import config from './site.config.js';

const pages = ['index', 'commander', 'mentions-legales', 'confidentialite'];
const titre = 'Vantedge Legal Intelligence';
const { tarifs } = config;
const euros = (n) => `${n.toLocaleString('fr-FR')}\u00a0€`;
const prix = (n, suite = '') => (n == null ? 'Sur devis' : `Dès ${euros(n)} HT${suite}`);
const supplements = [
  tarifs.zoneSupplementaire != null && `territoire supplémentaire, ${euros(tarifs.zoneSupplementaire)}`,
  tarifs.anneeSupplementaire != null && `12 mois d’historique en plus, ${euros(tarifs.anneeSupplementaire)}`,
].filter(Boolean).join(' ; ');
/** Textes calculés à partir des tarifs : l'accueil et la page de commande ne peuvent pas diverger. */
const textes = {
  ...config.textes,
  PRIX_ETUDE: prix(tarifs.etude), PRIX_DIAGNOSTIC: prix(tarifs.diagnostic), PRIX_SUIVI: prix(tarifs.suivi, ' par trimestre'),
  NOTE_PRIX: tarifs.etude == null ? 'Prix confirmés par devis.' : `Prix hors taxes, pour un territoire et 12 mois de recherches.${supplements && ` En option : ${supplements}.`}`,
};
const brut = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** Remplit les textes {{...}}, et produit données structurées, canonical et sitemap. */
function site() {
  return {
    name: 'site-vantedge',
    transformIndexHtml: {
      order: 'pre',
      handler(html, { path }) {
        html = html.replace(/\{\{(\w+)\}\}/g, (_, cle) => {
          if (!(cle in textes)) throw new Error(`Texte inconnu dans site.config.js : ${cle}`);
          return textes[cle];
        });
        // Espaces insécables devant la ponctuation haute, comme le veut l'usage français.
        html = html.replace(/>([^<]+)</g, (_, t) => `>${t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')}<`);
        const balises = [];
        const accueil = path.endsWith('index.html');
        if (config.url) {
          const adresse = `${config.url}/${accueil ? '' : path.replace(/^\//, '')}`;
          balises.push({ tag: 'link', attrs: { rel: 'canonical', href: adresse }, injectTo: 'head' });
          balises.push({ tag: 'meta', attrs: { property: 'og:url', content: adresse }, injectTo: 'head' });
          balises.push({ tag: 'meta', attrs: { property: 'og:image', content: `${config.url}/relief-france.jpg` }, injectTo: 'head' });
        }
        if (accueil) {
          // La FAQ structurée est lue dans la page : les deux ne peuvent pas diverger.
          const questions = [...html.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
          const organisation = { '@type': 'Organization', '@id': '#organisation', name: titre, ...(config.url && { url: config.url }) };
          const graphe = [
            organisation,
            { '@type': 'WebSite', name: titre, inLanguage: 'fr-FR', publisher: { '@id': '#organisation' }, ...(config.url && { url: config.url }) },
            {
              '@type': 'Service', name: 'Études de marché juridique par domaine et par territoire',
              serviceType: 'Étude de marché', areaServed: { '@type': 'Country', name: 'France' },
              audience: { '@type': 'Audience', audienceType: 'Avocats et professionnels du droit' },
              provider: { '@id': '#organisation' },
            },
            {
              '@type': 'FAQPage',
              mainEntity: questions.map(([, q, r]) => ({ '@type': 'Question', name: brut(q), acceptedAnswer: { '@type': 'Answer', text: brut(r) } })),
            },
          ];
          balises.push({ tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify({ '@context': 'https://schema.org', '@graph': graphe }), injectTo: 'head' });
        }
        return { html, tags: balises };
      },
    },
    generateBundle() {
      if (!config.url) return;
      const adresses = pages.map((p) => `<url><loc>${config.url}/${p === 'index' ? '' : `${p}.html`}</loc></url>`).join('');
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${adresses}</urlset>` });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${config.url}/sitemap.xml\n` });
    },
  };
}

export default defineConfig({
  base: './', // le site fonctionne à la racine comme dans un sous-dossier
  plugins: [site()],
  build: {
    chunkSizeWarningLimit: 700, // Three.js, chargé après le texte
    rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, fileURLToPath(new URL(`${p}.html`, import.meta.url))])) },
  },
});
