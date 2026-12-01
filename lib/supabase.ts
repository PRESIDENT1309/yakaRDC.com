import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const URL_CONFIGUREE = process.env.EXPO_PUBLIC_SUPABASE_URL!;

/**
 * `meme-origine` : la base est servie à la même adresse que le site, derrière
 * la passerelle de `local/publier.mjs`. Cette adresse publique n'est connue
 * qu'au lancement du tunnel, après la construction du site : on la lit donc
 * dans la barre d'adresse plutôt que de l'inscrire dans le code compilé.
 */
const MEME_ORIGINE = URL_CONFIGUREE === 'meme-origine' && Platform.OS === 'web' && typeof window !== 'undefined';
const SUPABASE_URL = MEME_ORIGINE ? window.location.origin : URL_CONFIGUREE;

/**
 * Vrai quand l'application parle à la base de test de la machine (dossier
 * `local/`, lancée par `npm run web:local` ou `npm run publier`) et non au
 * projet Supabase.
 *
 * Sert à l'afficher à l'écran : les deux se ressemblent trait pour trait, et
 * l'on ne doit jamais se demander dans laquelle on vient de créer un compte
 * ou de valider une demande.
 */
export const BASE_DE_TEST = MEME_ORIGINE || /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(SUPABASE_URL ?? '');
/**
 * Clé publique du client.
 *
 * Supabase remplace les clés héritées (JWT `eyJ…`, role anon) par des clés
 * publiables (`sb_publishable_…`). Sur ce projet, la passerelle des Edge
 * Functions a cessé d'accepter la clé héritée — elle répond
 * INVALID_CREDENTIALS avant même de regarder le jeton — alors que PostgREST
 * la tolère encore. D'où une app à moitié fonctionnelle, difficile à
 * diagnostiquer.
 *
 * On préfère donc la clé publiable dès qu'elle est renseignée, sans casser
 * les installations restées sur l'ancienne.
 */
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// expo-secure-store ne fonctionne pas sur le web — on adapte selon la plateforme
const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Sur web : localStorage (undefined = défaut Supabase)
    // Sur mobile : SecureStore
    storage: Platform.OS !== 'web' ? ExpoSecureStoreAdapter : undefined,
    autoRefreshToken: true,
    persistSession: true,
    // CRITIQUE : permet à Supabase de détecter automatiquement le code OAuth
    // dans l'URL de callback et d'échanger le PKCE code_verifier
    detectSessionInUrl: Platform.OS === 'web',
  },
  // Publié par ngrok (npm run ngrok), l'offre gratuite intercale une page
  // d'avertissement devant les requêtes d'un navigateur ; cet en-tête l'évite
  // aux appels de l'app. Sans effet derrière Cloudflare.
  ...(MEME_ORIGINE ? { global: { headers: { 'ngrok-skip-browser-warning': '1' } } } : {}),
});