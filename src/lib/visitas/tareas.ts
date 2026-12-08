/** Tareas del parte de visita. Se guardan por su clave. */
export const TAREAS = {
  SKIMMERS: "Cestos de skimmers vaciados",
  PREFILTRO: "Prefiltro de la bomba limpio",
  SUPERFICIE: "Superficie recogida",
  CEPILLADO: "Paredes cepilladas",
  FONDO: "Fondo aspirado",
  LINEA_AGUA: "Línea de agua limpia",
  CONTRALAVADO: "Contralavado del filtro",
  NIVEL: "Nivel de agua ajustado",
  EQUIPO: "Equipo revisado (bomba, clorador, dosificadores)",
  DUCHAS: "Duchas y playa de la piscina revisadas",
} as const;

export type Tarea = keyof typeof TAREAS;

export const esTarea = (t: string): t is Tarea => t in TAREAS;
