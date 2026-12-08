export const CORE_ROUTES = [
  'personajes',
  'misiones',
  'edicion',
  'dialogos',
  'apariencia',
  'eventos',
  'preguntas',
  'minijuegos',
] as const;

export const isCoreRoute = () =>
  CORE_ROUTES.includes(
    location.hash.replace(/^#\//, '').split('?')[0] as (typeof CORE_ROUTES)[number]
  );
