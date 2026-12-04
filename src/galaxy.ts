export const GALAXY_WORLDS = [
  {
    place: 'polis',
    name: 'La Polis de las Ideas',
    era: 'Antigüedad',
    mentor: 'socr',
    image: 'world-polis.png',
    description:
      'Desciende a la Polis, entra en la caverna y descubre lo que hay más allá de las sombras.',
    tag: 'Aventura circular',
  },
  {
    place: 'medieval',
    name: 'Fe y Razón',
    era: 'Edad Media',
    mentor: 'agus',
    image: 'world-medieval.png',
    description: 'Conversa con Agustín sobre la memoria, el tiempo y la búsqueda interior.',
    tag: 'Visita breve',
  },
  {
    place: 'modern',
    name: 'El Planeta de la Duda',
    era: 'Edad Moderna',
    mentor: 'desc',
    image: 'world-modern.png',
    description: 'Encuentra a Descartes y examina qué puede resistir a la duda.',
    tag: 'Visita breve',
  },
  {
    place: 'contemporary',
    name: 'La Ciudad de los Ojos',
    era: 'Pensamiento contemporáneo',
    mentor: 'fouc',
    image: 'world-contemporary.png',
    description: 'Explora con Foucault las relaciones entre la mirada, el saber y el poder.',
    tag: 'Visita breve',
  },
] as const;
