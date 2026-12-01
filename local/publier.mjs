/**
 * Publie l'application sur Internet par un tunnel, avec la base de test locale.
 *
 * ===========================================================================
 * MODE D'EMPLOI
 * ===========================================================================
 *
 * POURQUOI
 * Le projet Supabase en ligne ne répond plus. Pour montrer l'application à
 * quelqu'un ou l'essayer sur un téléphone, on la sert depuis cette machine,
 * avec la base locale (dossier `local/`), à une adresse publique ouverte par
 * un tunnel.
 *
 * LES COMMANDES
 *   npm run publier     tunnel Cloudflare (cloudflared) : gratuit, sans compte,
 *                       sans page d'avertissement. L'adresse, en
 *                       *.trycloudflare.com, change à chaque lancement.
 *   npm run ngrok       tunnel ngrok : adresse fixe avec un compte gratuit,
 *                       mais ngrok montre à chaque nouveau visiteur une page
 *                       d'avertissement (« Visit Site »), que seule l'offre
 *                       payante supprime.
 * Chacune ouvre le tunnel, démarre la base locale, construit le site dans
 * `dist-publie/`, puis affiche l'adresse à partager. Ctrl+C arrête tout.
 *
 * OPTIONS (après `--`, par exemple `npm run publier -- --sans-build`)
 *   --sans-build        réutilise `dist-publie/` sans reconstruire (démarrage en
 *                       quelques secondes ; à éviter après une modification du code)
 *   --sans-email        aucun email réel ne part (voir EMAILS)
 *   --url=<domaine>     ngrok seulement : domaine fixe, par exemple
 *                       `--url=yaka.ngrok-free.app`
 *   --port=<n>          port local de la passerelle (défaut 8090)
 *
 * PROGRAMMES NÉCESSAIRES
 *   cloudflared   installé par `winget install Cloudflare.cloudflared`
 *   ngrok         avec son jeton de compte (`ngrok config add-authtoken …`)
 * Chemins imposables par YAKA_CLOUDFLARED_BIN et YAKA_NGROK_BIN.
 *
 * CE QUI EST PUBLIÉ, À UNE SEULE ADRESSE
 *   /                   le site (dossier dist-publie/, mêmes réécritures que vercel.json)
 *   /rest/v1 …          la base locale : /rest/v1, /auth/v1, /storage/v1, /functions/v1
 * Le site lit l'adresse de la base dans la barre d'adresse (lib/supabase.ts,
 * valeur `meme-origine`) : un même `dist-publie/` vaut pour n'importe quelle
 * adresse de tunnel. La base reçoit l'adresse publique : les images, les liens
 * des emails et les retours après connexion pointent sur elle.
 *
 * EMAILS
 * Activés par défaut : les fonctions (approbation d'un partenaire, mot de passe
 * oublié, accusé de réception d'une demande) reçoivent les clés de
 * `supabase/functions/.env` et envoient de VRAIS emails. Les liens qu'ils
 * contiennent mènent à l'adresse du tunnel, qui ne fonctionne que tant que
 * cette commande tourne — et, avec Cloudflare, que jusqu'au prochain
 * lancement. MailerSend refuse l'envoi tant que le domaine de MAIL_FROM n'est
 * pas vérifié chez lui ; l'application continue alors sans email (le mot de
 * passe provisoire d'un partenaire approuvé s'affiche à l'administrateur).
 *
 * COMPTES DE TEST (mot de passe commun : Yaka-test-2026)
 *   admin@yakardc.test, partenaire@yakardc.test, voyageur@yakardc.test
 * Ils sont publiés avec le reste : toute personne qui a l'adresse et lit ce
 * fichier peut s'en servir. Ne partagez l'adresse qu'avec des personnes de
 * confiance, et ne mettez aucune donnée réelle dans cette base.
 *
 * LIMITES
 *  - La machine doit rester allumée et cette commande lancée.
 *  - La base locale IMITE Supabase ; ses règles d'accès sont approximatives
 *    (local/regles.mjs). Ce n'est pas une mise en production.
 *  - Une nouvelle adresse Cloudflare met parfois quelques secondes à répondre
 *    après son annonce.
 *  - La connexion avec Google n'existe pas en local.
 *  - Une base locale déjà lancée (`npm run web:local`) doit être arrêtée : la
 *    base doit démarrer en connaissant l'adresse publique.
 * ===========================================================================
 */
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import zlib from 'node:zlib';

import { CLE_PUBLIQUE, PORT_PAR_DEFAUT, demarrerServeur, serveurDejaLance } from './serveur.mjs';

const ETIQUETTE = '[publier]';
const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.resolve(ICI, '..');
const NOM_SITE = 'dist-publie';
const SITE = path.join(RACINE, NOM_SITE);
const PREFIXES_API = ['/rest/v1', '/auth/v1', '/storage/v1', '/functions/v1'];

// ── Options ──────────────────────────────────────────────────────────────

const options = { tunnel: 'cloudflare', build: true, email: true, url: process.env.YAKA_NGROK_URL || null, port: 8090 };
for (const arg of process.argv.slice(2)) {
  if (arg === '--ngrok') options.tunnel = 'ngrok';
  else if (arg === '--sans-build') options.build = false;
  else if (arg === '--sans-email') options.email = false;
  else if (arg.startsWith('--url=')) options.url = arg.slice(6);
  else if (arg.startsWith('--port=')) options.port = Number(arg.slice(7));
  else {
    console.error(`${ETIQUETTE} option inconnue : ${arg}. Options : --ngrok, --sans-build, --sans-email, --url=<domaine>, --port=<n>`);
    process.exit(2);
  }
}
if (options.url && options.tunnel !== 'ngrok') {
  console.error(`${ETIQUETTE} --url ne vaut que pour ngrok (npm run ngrok) : Cloudflare attribue lui-même l'adresse.`);
  process.exit(2);
}
if (options.url && !/^(https?:\/\/)?[a-z0-9.-]+$/i.test(options.url)) {
  console.error(`${ETIQUETTE} --url attend un nom de domaine, par exemple yaka.ngrok-free.app`);
  process.exit(2);
}
if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
  console.error(`${ETIQUETTE} --port attend un numéro de port`);
  process.exit(2);
}

// ── Passerelle : le site et la base à la même adresse ───────────────────

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

let portBase = null;
let pret = false;

/** Fichier de `dist-publie/` servi pour ce chemin, ou null. Jamais hors du dossier. */
function fichierPour(chemin) {
  let relatif;
  try { relatif = decodeURIComponent(chemin); } catch { return null; }
  const cible = path.resolve(SITE, `.${relatif}`);
  if (cible !== SITE && !cible.startsWith(SITE + path.sep)) return null;
  for (const essai of [cible, path.join(cible, 'index.html')]) {
    try { if (statSync(essai).isFile()) return essai; } catch { /* absent */ }
  }
  return null;
}

// Tout ce qui sort de la passerelle remonte par la connexion Internet de la
// machine, souvent lente en envoi : le script principal (4 Mo) mettait plus
// de 30 s à arriver. Compressé, il pèse cinq fois moins. Chaque fichier n'est
// compressé qu'une fois, puis gardé en mémoire.
const COMPRESSIBLES = new Set(['.html', '.js', '.css', '.json', '.map', '.txt', '.xml', '.webmanifest', '.svg', '.ttf', '.otf', '.ico']);
const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);
const compresses = new Map();

function compresser(fichier, encodage) {
  const cle = `${encodage}:${fichier}:${statSync(fichier).mtimeMs}`;
  if (!compresses.has(cle)) {
    compresses.set(cle, readFile(fichier).then((contenu) => (encodage === 'br'
      ? brotli(contenu, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } })
      : gzip(contenu, { level: 9 }))));
  }
  return compresses.get(cle);
}

/** Compresse d'avance tout le site : le premier visiteur n'attend pas la compression. */
function prechauffer(dossier = SITE) {
  for (const entree of readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, entree.name);
    if (entree.isDirectory()) prechauffer(chemin);
    else if (COMPRESSIBLES.has(path.extname(chemin).toLowerCase())) compresser(chemin, 'br').catch(() => {});
  }
}

async function envoyerFichier(requete, reponse, fichier, statut = 200) {
  const extension = path.extname(fichier).toLowerCase();
  const immuable = /[\\/](_expo[\\/]static|assets)[\\/]/.test(fichier);
  const acceptees = String(requete.headers['accept-encoding'] ?? '');
  const encodage = !COMPRESSIBLES.has(extension) ? null
    : /\bbr\b/.test(acceptees) ? 'br'
      : /\bgzip\b/.test(acceptees) ? 'gzip' : null;
  const entetes = {
    'Content-Type': TYPES[extension] ?? 'application/octet-stream',
    'Cache-Control': immuable ? 'public, max-age=31536000, immutable' : 'no-cache',
    Vary: 'Accept-Encoding',
  };
  if (encodage) {
    const contenu = await compresser(fichier, encodage);
    reponse.writeHead(statut, { ...entetes, 'Content-Encoding': encodage, 'Content-Length': contenu.length });
    reponse.end(requete.method === 'HEAD' ? undefined : contenu);
    return;
  }
  reponse.writeHead(statut, { ...entetes, 'Content-Length': statSync(fichier).size });
  if (requete.method === 'HEAD') reponse.end();
  else createReadStream(fichier).pipe(reponse);
}

function servirSite(requete, reponse, chemin) {
  if (requete.method !== 'GET' && requete.method !== 'HEAD') {
    reponse.writeHead(405, { Allow: 'GET, HEAD' });
    reponse.end();
    return;
  }
  const fichier = fichierPour(chemin);
  if (fichier) return envoyerFichier(requete, reponse, fichier);
  // Même réécriture que vercel.json : une fiche sans page générée reçoit le gabarit.
  if (/^\/listing\/[^/]+\/?$/.test(chemin)) {
    const gabarit = fichierPour('/listing/_gabarit/index.html');
    if (gabarit) return envoyerFichier(requete, reponse, gabarit);
  }
  const page404 = fichierPour('/404.html');
  if (page404) return envoyerFichier(requete, reponse, page404, 404);
  reponse.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  reponse.end('Page introuvable');
}

function relayerVersBase(requete, reponse) {
  const amont = http.request({
    host: '127.0.0.1',
    port: portBase,
    method: requete.method,
    path: requete.url,
    headers: { ...requete.headers, host: `127.0.0.1:${portBase}` },
  }, (reponseBase) => {
    reponse.writeHead(reponseBase.statusCode ?? 502, reponseBase.headers);
    reponseBase.pipe(reponse);
  });
  amont.on('error', (erreur) => {
    if (!reponse.headersSent) reponse.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    reponse.end(JSON.stringify({ message: `Base locale injoignable : ${erreur.message}` }));
  });
  requete.pipe(amont);
}

const passerelle = http.createServer((requete, reponse) => {
  // Une adresse de démonstration n'a pas à finir dans un moteur de recherche,
  // en concurrence avec le vrai site.
  reponse.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const chemin = new URL(requete.url ?? '/', 'http://passerelle').pathname;
  if (!pret) {
    reponse.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '20' });
    reponse.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta http-equiv="refresh" content="20">'
      + '<title>YakaRDC</title><p style="font-family:sans-serif;padding:2rem">YakaRDC démarre, la page se rechargera d\'elle-même dans quelques secondes.</p></html>');
    return;
  }
  if (PREFIXES_API.some((debut) => chemin === debut || chemin.startsWith(`${debut}/`))) {
    relayerVersBase(requete, reponse);
    return;
  }
  Promise.resolve(servirSite(requete, reponse, chemin)).catch((erreur) => {
    console.error(`${ETIQUETTE} ERREUR en servant ${chemin} : ${erreur.message}`);
    if (!reponse.headersSent) reponse.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    reponse.end('Erreur interne');
  });
});

// ── Tunnels ──────────────────────────────────────────────────────────────

/**
 * Chemin d'un exécutable : variable d'environnement, sinon PATH, sinon les
 * emplacements d'installation connus (Windows).
 */
function trouverBinaire(nom, variable, emplacements) {
  if (process.env[variable]) return process.env[variable];
  if (process.platform !== 'win32') return nom;
  const trouve = spawnSync('where.exe', [`${nom}.exe`], { encoding: 'utf8' });
  const premier = trouve.status === 0 ? trouve.stdout.split(/\r?\n/).find(Boolean) : null;
  if (premier) return premier.trim();
  const connu = emplacements.find((chemin) => existsSync(chemin));
  if (connu) return connu;
  return null;
}

const TUNNELS = {
  cloudflare: {
    nom: 'Cloudflare',
    binaire: () => trouverBinaire('cloudflared', 'YAKA_CLOUDFLARED_BIN', [
      path.join(process.env['ProgramFiles(x86)'] ?? '', 'cloudflared', 'cloudflared.exe'),
      path.join(process.env.ProgramFiles ?? '', 'cloudflared', 'cloudflared.exe'),
    ]),
    installation: 'Installez-le : winget install Cloudflare.cloudflared (ou indiquez son chemin dans YAKA_CLOUDFLARED_BIN).',
    // Tunnel « rapide » : sans compte, adresse *.trycloudflare.com tirée au sort.
    args: (port) => ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`],
    /** Rend l'adresse publique si la ligne l'annonce, une erreur si elle en décrit une. */
    lire(ligne) {
      const adresse = ligne.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (adresse) return { url: adresse[0] };
      if (/\bERR\b/.test(ligne)) return { erreur: ligne.replace(/^\S+\s+ERR\s+/, '').trim() };
      return null;
    },
  },
  ngrok: {
    nom: 'ngrok',
    binaire: () => trouverBinaire('ngrok', 'YAKA_NGROK_BIN', [
      path.join(process.env.APPDATA ?? '', 'npm', 'node_modules', 'ngrok', 'bin', 'ngrok.exe'),
    ]),
    installation: 'Installez ngrok (https://ngrok.com/download) ou indiquez son chemin dans YAKA_NGROK_BIN.',
    args(port) {
      const args = ['http', String(port), '--log=stdout', '--log-format=json'];
      if (options.url) args.push(`--url=${options.url.replace(/^https?:\/\//, '')}`);
      return args;
    },
    lire(ligne) {
      let entree;
      try { entree = JSON.parse(ligne); } catch { return ligne.trim() ? { erreur: ligne.trim() } : null; }
      if (entree.msg === 'started tunnel' && entree.url) return { url: entree.url };
      if (['eror', 'crit'].includes(entree.lvl) && entree.err) return { erreur: String(entree.err).trim() };
      return null;
    },
  },
};

const tunnel = TUNNELS[options.tunnel];
let processusTunnel = null;

/** Ouvre le tunnel et rend son adresse publique, lue dans le journal du programme. */
function ouvrirTunnel(port) {
  const binaire = tunnel.binaire();
  if (!binaire) throw new Error(`${tunnel.nom} introuvable. ${tunnel.installation}`);
  processusTunnel = spawn(binaire, tunnel.args(port), { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  return new Promise((resoudre, rejeter) => {
    const erreurs = [];
    const delai = setTimeout(() => rejeter(new Error(`${tunnel.nom} n'a pas ouvert de tunnel en 60 s. ${erreurs.join(' ')}`)), 60000);
    const suivre = (flux) => readline.createInterface({ input: flux }).on('line', (ligne) => {
      const lu = tunnel.lire(ligne);
      if (lu?.url) {
        clearTimeout(delai);
        resoudre(lu.url.replace(/\/+$/, ''));
      } else if (lu?.erreur) {
        erreurs.push(lu.erreur);
      }
    });
    suivre(processusTunnel.stdout);
    suivre(processusTunnel.stderr);
    processusTunnel.once('error', (erreur) => { clearTimeout(delai); rejeter(erreur); });
    processusTunnel.once('exit', (code) => {
      clearTimeout(delai);
      rejeter(new Error(`${tunnel.nom} s'est arrêté (code ${code}). ${erreurs.join(' ') || 'Vérifiez votre connexion à Internet.'}`));
    });
  });
}

// ── Construction du site ─────────────────────────────────────────────────

const cliExpo = createRequire(path.join(RACINE, 'package.json')).resolve('expo/bin/cli');
let enfant = null;

function executer(args, env) {
  return new Promise((resoudre, rejeter) => {
    enfant = spawn(process.execPath, args, { cwd: RACINE, env, stdio: 'inherit' });
    enfant.once('error', rejeter);
    enfant.once('exit', (code, signal) => {
      enfant = null;
      if (code === 0) resoudre();
      else rejeter(new Error(`${path.basename(args[args[0] === cliExpo ? 1 : 0])} a échoué (code ${code ?? signal})`));
    });
  });
}

async function construireSite(urlInterneBase) {
  const env = {
    ...process.env,
    EXPO_PUBLIC_SUPABASE_URL: 'meme-origine',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: CLE_PUBLIQUE,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: CLE_PUBLIQUE,
    // Cache les fichiers .env à Metro et isole son cache (voir l'en-tête du fichier).
    EXPO_OVERRIDE_METRO_CONFIG: path.join(ICI, 'metro.config.cjs'),
  };
  await executer([cliExpo, 'export', '-p', 'web', '--output-dir', NOM_SITE, '--clear'], env);
  // Les pages des fiches sont générées depuis la base locale, jointe directement.
  await executer([path.join(RACINE, 'scripts', 'postbuild-web.mjs')], {
    ...env,
    EXPO_PUBLIC_SUPABASE_URL: urlInterneBase,
    YAKA_DIST: NOM_SITE,
  });
}

// ── Lancement ────────────────────────────────────────────────────────────

let base = null;
let arretEnCours = false;

async function arreter(code) {
  if (arretEnCours) return;
  arretEnCours = true;
  enfant?.kill();
  processusTunnel?.removeAllListeners('exit');
  processusTunnel?.kill();
  passerelle.closeAllConnections();
  await new Promise((resoudre) => passerelle.close(() => resoudre()));
  if (base) {
    await base.arreter();
    console.log(`${ETIQUETTE} base locale arrêtée`);
  }
  process.exit(code);
}
process.on('SIGINT', () => arreter(0));
process.on('SIGTERM', () => arreter(0));

try {
  const portDeLaBase = Number(process.env.YAKA_LOCAL_PORT ?? PORT_PAR_DEFAUT);
  if (await serveurDejaLance(`http://127.0.0.1:${portDeLaBase}`)) {
    throw new Error(`une base locale tourne déjà sur le port ${portDeLaBase} (npm run web:local ?). Arrêtez-la : la base doit démarrer en connaissant l'adresse publique.`);
  }
  if (!options.build && !existsSync(path.join(SITE, 'index.html'))) {
    console.log(`${ETIQUETTE} ${NOM_SITE}/ n'existe pas encore : --sans-build ignoré, le site va être construit`);
    options.build = true;
  }

  await new Promise((resoudre, rejeter) => {
    passerelle.once('error', (erreur) => rejeter(erreur.code === 'EADDRINUSE'
      ? new Error(`le port ${options.port} est déjà pris ; choisissez-en un autre avec --port=<n>`)
      : erreur));
    passerelle.listen(options.port, '127.0.0.1', resoudre);
  });

  console.log(`${ETIQUETTE} ouverture du tunnel ${tunnel.nom}…`);
  const urlPublique = await ouvrirTunnel(options.port);
  processusTunnel.once('exit', (code) => {
    console.error(`${ETIQUETTE} ${tunnel.nom} s'est arrêté (code ${code}) : l'adresse publique ne répond plus.`);
    arreter(1);
  });
  console.log(`${ETIQUETTE} tunnel ouvert : ${urlPublique}`);

  base = await demarrerServeur({
    port: portDeLaBase,
    urlPublique,
    urlApp: urlPublique,
    sansEmail: !options.email,
  });
  portBase = base.port;

  if (options.build) {
    console.log(`${ETIQUETTE} construction du site dans ${NOM_SITE}/ (une à deux minutes)…`);
    await construireSite(`http://127.0.0.1:${portBase}`);
  }
  prechauffer();
  pret = true;

  console.log([
    '',
    '='.repeat(72),
    `  YakaRDC est en ligne : ${urlPublique}`,
    '',
    '  Comptes de test (mot de passe Yaka-test-2026) :',
    '    admin@yakardc.test · partenaire@yakardc.test · voyageur@yakardc.test',
    `  Emails réels : ${options.email ? 'activés (MailerSend refuse tant que le domaine n\'est pas vérifié)' : 'désactivés (--sans-email)'}`,
    options.tunnel === 'ngrok'
      ? '  Première visite : ngrok affiche un avertissement, cliquer « Visit Site ».'
      : '  Cette adresse change à chaque lancement : la repartager après un redémarrage.',
    '  Ctrl+C pour tout arrêter.',
    '='.repeat(72),
    '',
  ].join('\n'));
} catch (erreur) {
  console.error(`${ETIQUETTE} ${erreur.message}`);
  await arreter(1);
}
