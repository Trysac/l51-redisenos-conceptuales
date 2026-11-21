/** Case 2 "after": Senderos Qhapaq Trek (fictitious). Bilingual content and itineraries. */
export interface Tour {
  slug: string;
  days: number;
  maxAltitude: number;
  difficulty: 'moderate' | 'challenging';
  priceUsd: number;
  image: string;
  es: { name: string; summary: string; alt: string; itinerary: string[] };
  en: { name: string; summary: string; alt: string; itinerary: string[] };
}

export const tours: Tour[] = [
  {
    slug: 'salkantay',
    days: 5,
    maxAltitude: 4600,
    difficulty: 'challenging',
    priceUsd: 650,
    image: 'salkantay',
    es: {
      name: 'Salkantay a Machu Picchu',
      summary:
        'El paso de 4.600 m junto al nevado Salkantay, bosque de nubes y la llegada a Machu Picchu.',
      alt: 'Montaña nevada sobre un valle verde al amanecer',
      itinerary: [
        'Cusco – Soraypampa y laguna Humantay',
        'Paso Salkantay – Chaullay',
        'Chaullay – La Playa por el bosque de nubes',
        'Llactapata – Aguas Calientes',
        'Machu Picchu y regreso a Cusco',
      ],
    },
    en: {
      name: 'Salkantay to Machu Picchu',
      summary:
        'The 4,600 m pass beside Salkantay peak, cloud forest and the arrival at Machu Picchu.',
      alt: 'Snow-capped mountain above a green valley at dawn',
      itinerary: [
        'Cusco – Soraypampa and Humantay lake',
        'Salkantay pass – Chaullay',
        'Chaullay – La Playa through cloud forest',
        'Llactapata – Aguas Calientes',
        'Machu Picchu and return to Cusco',
      ],
    },
  },
  {
    slug: 'lares',
    days: 4,
    maxAltitude: 4450,
    difficulty: 'moderate',
    priceUsd: 520,
    image: 'lares',
    es: {
      name: 'Lares y Valle Sagrado',
      summary:
        'Comunidades tejedoras, aguas termales y lagunas altoandinas, con menos gente que el Camino Inca.',
      alt: 'Laguna altoandina entre cerros ocres',
      itinerary: [
        'Cusco – Lares y baños termales',
        'Lares – Cuncani por el abra',
        'Cuncani – Ollantaytambo',
        'Machu Picchu y regreso',
      ],
    },
    en: {
      name: 'Lares and the Sacred Valley',
      summary:
        'Weaving communities, hot springs and high Andean lakes, with fewer people than the Inca Trail.',
      alt: 'High Andean lake between ochre hills',
      itinerary: [
        'Cusco – Lares and hot springs',
        'Lares – Cuncani over the pass',
        'Cuncani – Ollantaytambo',
        'Machu Picchu and return',
      ],
    },
  },
  {
    slug: 'choquequirao',
    days: 4,
    maxAltitude: 3050,
    difficulty: 'challenging',
    priceUsd: 580,
    image: 'choquequirao',
    es: {
      name: 'Choquequirao',
      summary:
        'La "hermana" de Machu Picchu, a la que solo se llega a pie cruzando el cañón del Apurímac.',
      alt: 'Terrazas incas en la ladera de un cañón profundo',
      itinerary: [
        'Cusco – Capuliyoc – Chiquisca',
        'Chiquisca – Choquequirao',
        'Visita completa a Choquequirao',
        'Regreso a Capuliyoc y Cusco',
      ],
    },
    en: {
      name: 'Choquequirao',
      summary: 'Machu Picchu’s "sister", reachable only on foot across the Apurímac canyon.',
      alt: 'Inca terraces on the slope of a deep canyon',
      itinerary: [
        'Cusco – Capuliyoc – Chiquisca',
        'Chiquisca – Choquequirao',
        'Full visit to Choquequirao',
        'Back to Capuliyoc and Cusco',
      ],
    },
  },
  {
    slug: 'vinicunca',
    days: 1,
    maxAltitude: 5036,
    difficulty: 'moderate',
    priceUsd: 70,
    image: 'vinicunca',
    es: {
      name: 'Montaña de Colores',
      summary:
        'Salida a las 4:00 a.m. para llegar antes que los grupos grandes. Ideal para aclimatar.',
      alt: 'Cerro con franjas rojas, amarillas y verdes',
      itinerary: ['Cusco – Vinicunca – Cusco, con desayuno y almuerzo'],
    },
    en: {
      name: 'Rainbow Mountain',
      summary: 'A 4 a.m. start to arrive before the big groups. Good for acclimatising.',
      alt: 'Hill striped in red, yellow and green',
      itinerary: ['Cusco – Vinicunca – Cusco, with breakfast and lunch'],
    },
  },
];

export const trekking = {
  name: 'Senderos Qhapaq Trek',
  base: '/demos/trekking/despues',
  email: 'reservas@senderos-qhapaq.example',
  nav: {
    es: [
      ['', 'Inicio'],
      ['tours/', 'Tours'],
      ['galeria/', 'Galería'],
      ['nosotros/', 'Nosotros'],
      ['reservas/', 'Reservas'],
    ],
    en: [
      ['', 'Home'],
      ['tours/', 'Tours'],
      ['galeria/', 'Gallery'],
      ['nosotros/', 'About us'],
      ['reservas/', 'Book'],
    ],
  },
  hero: {
    es: {
      title: 'Trekking en los Andes con guías de Cusco',
      lead: 'Grupos de máximo 8 personas, guías quechuahablantes y cupos confirmados en 24 horas.',
      cta: 'Ver tours',
    },
    en: {
      title: 'Andean treks with guides from Cusco',
      lead: 'Groups of up to 8, Quechua-speaking guides and availability confirmed within 24 hours.',
      cta: 'See the treks',
    },
  },
  gallery: ['salkantay', 'lares', 'choquequirao', 'vinicunca', 'camp', 'guides'],
  galleryAlt: {
    camp: { es: 'Carpas iluminadas bajo un cielo estrellado', en: 'Lit tents under a starry sky' },
    guides: {
      es: 'Guía con poncho señalando el camino a un grupo',
      en: 'Guide in a poncho pointing the way to a group',
    },
  },
} as const;
