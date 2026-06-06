// Fonts for text layers. The default few are preloaded via a <link> in the root
// layout; the wider Google Fonts list is loaded on demand by ensureGoogleFonts.
export const FONTS = ['Poppins', 'Inter', 'Montserrat', 'Playfair Display', 'Roboto Slab'];

// Stylesheet for the default families (loaded eagerly in the layout).
export const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Montserrat:wght@400;600;700&family=Playfair+Display:wght@400;600;700&family=Poppins:wght@400;600;700&family=Roboto+Slab:wght@400;600;700&display=swap';

// A broad set of popular Google Fonts shown in the picker (previews load lazily).
export const GOOGLE_FONTS = [
  'Inter', 'Poppins', 'Roboto', 'Open Sans', 'Montserrat', 'Lato', 'Nunito', 'Nunito Sans', 'Raleway', 'Work Sans',
  'Rubik', 'DM Sans', 'Manrope', 'Mukta', 'Karla', 'Cabin', 'Source Sans 3', 'PT Sans', 'Noto Sans', 'Kanit',
  'Oswald', 'Barlow', 'Barlow Condensed', 'Archivo', 'Archivo Black', 'Archivo Narrow', 'Hind', 'Heebo', 'Assistant', 'Mulish',
  'Quicksand', 'Josefin Sans', 'Comfortaa', 'Fredoka', 'Baloo 2', 'Varela Round', 'Pacifico', 'Lobster', 'Lobster Two', 'Dancing Script',
  'Caveat', 'Satisfy', 'Great Vibes', 'Sacramento', 'Cookie', 'Kaushan Script', 'Permanent Marker', 'Shadows Into Light', 'Indie Flower', 'Amatic SC',
  'Bebas Neue', 'Anton', 'Teko', 'Fjalla One', 'Russo One', 'Righteous', 'Bungee', 'Staatliches', 'Passion One', 'Alfa Slab One',
  'Playfair Display', 'Merriweather', 'Lora', 'PT Serif', 'Roboto Slab', 'Bitter', 'Zilla Slab', 'Slabo 27px', 'Crimson Text', 'EB Garamond',
  'Cormorant Garamond', 'Libre Baskerville', 'Source Serif 4', 'Noto Serif', 'Spectral', 'Bodoni Moda', 'Abril Fatface', 'DM Serif Display', 'DM Serif Text', 'Frank Ruhl Libre',
  'Space Grotesk', 'Sora', 'Outfit', 'Lexend', 'Plus Jakarta Sans', 'Red Hat Display', 'Epilogue', 'Urbanist', 'Be Vietnam Pro', 'Figtree',
  'Fira Sans', 'Fira Sans Condensed', 'Titillium Web', 'Exo', 'Exo 2', 'Saira', 'Saira Condensed', 'Chivo', 'Cairo', 'Tajawal',
  'Dosis', 'Maven Pro', 'Catamaran', 'Signika', 'Signika Negative', 'Asap', 'Asap Condensed', 'Overpass', 'Yanone Kaffeesatz', 'Abel',
  'Pathway Gothic One', 'Khand', 'Rajdhani', 'Sarpanch', 'Orbitron', 'Audiowide', 'Black Ops One', 'Press Start 2P', 'VT323', 'Monoton',
  'Space Mono', 'JetBrains Mono', 'Fira Code', 'IBM Plex Mono', 'IBM Plex Sans', 'IBM Plex Serif', 'Source Code Pro', 'Inconsolata', 'Roboto Mono', 'Ubuntu Mono',
  'Ubuntu', 'Ubuntu Condensed', 'Roboto Condensed', 'Open Sans Condensed', 'PT Sans Narrow', 'Encode Sans', 'Encode Sans Condensed', 'Prompt', 'Sarabun', 'Mitr',
  'Pridi', 'Chakra Petch', 'Bai Jamjuree', 'K2D', 'Krub', 'Trirong', 'Charm', 'Athiti', 'Maitree', 'Niramit',
  'Crimson Pro', 'Newsreader', 'Petrona', 'Domine', 'Vollkorn', 'Arvo', 'Rokkitt', 'Aleo', 'Josefin Slab', 'Alegreya',
  'Alegreya Sans', 'Cardo', 'Old Standard TT', 'Marcellus', 'Cinzel', 'Cormorant', 'Sorts Mill Goudy', 'Gelasio', 'Tinos', 'Neuton',
  'Yellowtail', 'Allura', 'Parisienne', 'Marck Script', 'Damion', 'Courgette', 'Tangerine', 'Pinyon Script', 'Italianno', 'Norican',
  'Patrick Hand', 'Gloria Hallelujah', 'Architects Daughter', 'Covered By Your Grace', 'Reenie Beanie', 'Rock Salt', 'Gochi Hand', 'Schoolbell', 'Coming Soon', 'Neucha',
  'Concert One', 'Fredericka the Great', 'Luckiest Guy', 'Bangers', 'Chewy', 'Boogaloo', 'Bowlby One', 'Titan One', 'Sigmar One', 'Paytone One',
  'Hammersmith One', 'Changa One', 'Squada One', 'Bevan', 'Ultra', 'Yeseva One', 'Rozha One', 'Cormorant SC', 'Della Respira', 'Forum',
  'Quattrocento', 'Quattrocento Sans', 'Faustina', 'Literata', 'Piazzolla', 'Fraunces', 'Hepta Slab', 'Crete Round', 'Coustard', 'Sahitya',
  'Jost', 'Spline Sans', 'Albert Sans', 'Onest', 'Schibsted Grotesk', 'Hanken Grotesk', 'Bricolage Grotesque', 'Geologica', 'Instrument Sans', 'Gabarito',
];

// Families already covered by the eager layout stylesheet.
const loaded = new Set<string>(FONTS);

/** Inject a Google Fonts stylesheet for any families not yet loaded. */
export function ensureGoogleFonts(families: string[]): void {
  if (typeof document === 'undefined') return;
  const fresh = Array.from(new Set(families)).filter((f) => f && !loaded.has(f));
  if (!fresh.length) return;
  fresh.forEach((f) => loaded.add(f));
  const params = fresh
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;600;700`)
    .join('&');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${params}&display=swap`;
  document.head.appendChild(link);
}
