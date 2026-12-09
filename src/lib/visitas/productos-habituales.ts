/**
 * Productos que se usan en el mantenimiento de piscinas, para elegirlos de una lista.
 * Cada empresa los tiene en su catálogo desde el alta; pone sus precios y da de baja los que no use.
 */
export const PRODUCTOS_HABITUALES: { nombre: string; unidad: string; grupo: string }[] = [
  // Desinfección: cloro
  { grupo: "Cloro", nombre: "Cloro granulado rápido (dicloro 55-60 %)", unidad: "kg" },
  { grupo: "Cloro", nombre: "Cloro granulado sin estabilizar (hipoclorito cálcico)", unidad: "kg" },
  { grupo: "Cloro", nombre: "Cloro en pastillas rápidas (dicloro 20 g)", unidad: "pastilla" },
  { grupo: "Cloro", nombre: "Cloro en pastillas lentas (tricloro 200 g)", unidad: "pastilla" },
  { grupo: "Cloro", nombre: "Cloro en pastillas lentas (tricloro 250 g)", unidad: "pastilla" },
  { grupo: "Cloro", nombre: "Cloro en pastillas lentas (tricloro, a granel)", unidad: "kg" },
  { grupo: "Cloro", nombre: "Cloro multiacción en pastillas (200-250 g)", unidad: "pastilla" },
  { grupo: "Cloro", nombre: "Cloro multiacción (a granel)", unidad: "kg" },
  { grupo: "Cloro", nombre: "Cloro en pastillas de hipoclorito cálcico (sin estabilizante)", unidad: "pastilla" },
  { grupo: "Cloro", nombre: "Hipoclorito sódico líquido (cloro líquido)", unidad: "L" },
  { grupo: "Cloro", nombre: "Choque de cloro (supercloración)", unidad: "kg" },
  { grupo: "Cloro", nombre: "Neutralizador de cloro (tiosulfato)", unidad: "kg" },
  { grupo: "Cloro", nombre: "Estabilizante de cloro (ácido isocianúrico)", unidad: "kg" },
  // Otros desinfectantes
  { grupo: "Otros desinfectantes", nombre: "Bromo en pastillas", unidad: "kg" },
  { grupo: "Otros desinfectantes", nombre: "Activador de bromo", unidad: "kg" },
  { grupo: "Otros desinfectantes", nombre: "Oxígeno activo granulado", unidad: "kg" },
  { grupo: "Otros desinfectantes", nombre: "Oxígeno activo en pastillas", unidad: "pastilla" },
  { grupo: "Otros desinfectantes", nombre: "Oxígeno activo líquido (peróxido de hidrógeno)", unidad: "L" },
  { grupo: "Otros desinfectantes", nombre: "Activador de oxígeno activo", unidad: "L" },
  { grupo: "Otros desinfectantes", nombre: "Biguanida (PHMB)", unidad: "L" },
  // Electrólisis salina
  { grupo: "Sal", nombre: "Sal para clorador salino (saco 25 kg)", unidad: "saco" },
  { grupo: "Sal", nombre: "Sal para clorador salino", unidad: "kg" },
  { grupo: "Sal", nombre: "Limpiador de célula de electrólisis", unidad: "L" },
  // pH y equilibrio
  { grupo: "pH y equilibrio", nombre: "Minorador de pH sólido (bisulfato sódico)", unidad: "kg" },
  { grupo: "pH y equilibrio", nombre: "Minorador de pH líquido (ácido sulfúrico)", unidad: "L" },
  { grupo: "pH y equilibrio", nombre: "Minorador de pH líquido (ácido clorhídrico)", unidad: "L" },
  { grupo: "pH y equilibrio", nombre: "Incrementador de pH sólido (carbonato sódico)", unidad: "kg" },
  { grupo: "pH y equilibrio", nombre: "Incrementador de pH líquido", unidad: "L" },
  { grupo: "pH y equilibrio", nombre: "Incrementador de alcalinidad (bicarbonato sódico)", unidad: "kg" },
  { grupo: "pH y equilibrio", nombre: "Incrementador de dureza cálcica (cloruro cálcico)", unidad: "kg" },
  // Agua turbia y algas
  { grupo: "Agua turbia y algas", nombre: "Floculante líquido", unidad: "L" },
  { grupo: "Agua turbia y algas", nombre: "Floculante en cartuchos", unidad: "ud" },
  { grupo: "Agua turbia y algas", nombre: "Floculante sólido (sulfato de aluminio)", unidad: "kg" },
  { grupo: "Agua turbia y algas", nombre: "Clarificante líquido", unidad: "L" },
  { grupo: "Agua turbia y algas", nombre: "Clarificante en pastillas", unidad: "pastilla" },
  { grupo: "Agua turbia y algas", nombre: "Algicida", unidad: "L" },
  { grupo: "Agua turbia y algas", nombre: "Algicida de choque (algas negras y mostaza)", unidad: "L" },
  { grupo: "Agua turbia y algas", nombre: "Antialgas preventivo (mantenimiento)", unidad: "L" },
  { grupo: "Agua turbia y algas", nombre: "Antifosfatos", unidad: "L" },
  { grupo: "Agua turbia y algas", nombre: "Enzimas (eliminador de grasas y materia orgánica)", unidad: "L" },
  // Metales y cal
  { grupo: "Metales y cal", nombre: "Anticalcáreo", unidad: "L" },
  { grupo: "Metales y cal", nombre: "Secuestrante de metales (hierro, cobre)", unidad: "L" },
  { grupo: "Metales y cal", nombre: "Eliminador de manchas de metales", unidad: "kg" },
  // Limpieza
  { grupo: "Limpieza", nombre: "Limpiador de línea de flotación", unidad: "L" },
  { grupo: "Limpieza", nombre: "Desincrustante de paredes y fondo (ácido)", unidad: "L" },
  { grupo: "Limpieza", nombre: "Desengrasante de filtros", unidad: "L" },
  { grupo: "Limpieza", nombre: "Desincrustante de filtros", unidad: "L" },
  { grupo: "Limpieza", nombre: "Limpiador de cartuchos de filtro", unidad: "L" },
  { grupo: "Limpieza", nombre: "Limpiador de liner y PVC", unidad: "L" },
  { grupo: "Limpieza", nombre: "Limpiador de playas y bordes", unidad: "L" },
  { grupo: "Limpieza", nombre: "Antiespumante", unidad: "L" },
  // Invierno
  { grupo: "Invernaje", nombre: "Producto de invernaje", unidad: "L" },
  { grupo: "Invernaje", nombre: "Flotadores de invernaje", unidad: "ud" },
  // Filtración
  { grupo: "Filtración", nombre: "Arena de sílex filtrante (saco 25 kg)", unidad: "saco" },
  { grupo: "Filtración", nombre: "Vidrio filtrante (saco 20 kg)", unidad: "saco" },
  { grupo: "Filtración", nombre: "Zeolita filtrante (saco)", unidad: "saco" },
  { grupo: "Filtración", nombre: "Diatomeas", unidad: "kg" },
  { grupo: "Filtración", nombre: "Cartucho de filtro (recambio)", unidad: "ud" },
  { grupo: "Filtración", nombre: "Esferas filtrantes (fibra)", unidad: "ud" },
  // Análisis
  { grupo: "Análisis", nombre: "Reactivo DPD 1 (cloro libre)", unidad: "pastilla" },
  { grupo: "Análisis", nombre: "Reactivo DPD 3 (cloro total)", unidad: "pastilla" },
  { grupo: "Análisis", nombre: "Reactivo Phenol Red (pH)", unidad: "pastilla" },
  { grupo: "Análisis", nombre: "Reactivo de ácido isocianúrico", unidad: "pastilla" },
  { grupo: "Análisis", nombre: "Reactivo de alcalinidad", unidad: "pastilla" },
  { grupo: "Análisis", nombre: "Tiras de análisis", unidad: "ud" },
  { grupo: "Análisis", nombre: "Solución de calibración de sondas (pH / redox)", unidad: "ud" },
  // Recambios
  { grupo: "Recambios", nombre: "Cesto de skimmer", unidad: "ud" },
  { grupo: "Recambios", nombre: "Tapa de skimmer", unidad: "ud" },
  { grupo: "Recambios", nombre: "Junta tórica", unidad: "ud" },
  { grupo: "Recambios", nombre: "Cesto de prefiltro de bomba", unidad: "ud" },
  { grupo: "Recambios", nombre: "Manómetro de filtro", unidad: "ud" },
  { grupo: "Recambios", nombre: "Lámpara o foco LED", unidad: "ud" },
  { grupo: "Recambios", nombre: "Dosificador flotante", unidad: "ud" },
  { grupo: "Recambios", nombre: "Lubricante de juntas", unidad: "ud" },
];

export const GRUPOS_PRODUCTOS = [...new Set(PRODUCTOS_HABITUALES.map((x) => x.grupo))];
