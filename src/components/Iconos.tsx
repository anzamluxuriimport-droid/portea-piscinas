/** Iconos de línea (24×24, trazo 2), dibujados para la app. */
const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const Icono = {
  panel: () => (<svg {...base}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>),
  ruta: () => (<svg {...base}><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="5" r="2.5" /><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5" /></svg>),
  piscina: () => (<svg {...base}><path d="M2 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" /><path d="M2 13c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" /><path d="M8 13V5a2 2 0 0 1 4 0" /><path d="M16 13V5a2 2 0 0 1 4 0" /><path d="M8 8h8" /></svg>),
  clientes: () => (<svg {...base}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7" /><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></svg>),
  tecnicos: () => (<svg {...base}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" /></svg>),
  empresa: () => (<svg {...base}><path d="M3 21h18" /><path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" /><path d="M16 9h3a2 2 0 0 1 2 2v10" /><path d="M9 7h3M9 11h3M9 15h3" /></svg>),
  usuarios: () => (<svg {...base}><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 8.7-8.7" /><path d="m17 6 2.5 2.5" /><path d="m14.5 8.5 2 2" /></svg>),
  arriba: () => (<svg {...base}><path d="m6 15 6-6 6 6" /></svg>),
  abajo: () => (<svg {...base}><path d="m6 9 6 6 6-6" /></svg>),
  quitar: () => (<svg {...base}><path d="M18 6 6 18M6 6l12 12" /></svg>),
  navegar: () => (<svg {...base}><path d="m3 11 18-8-8 18-2-8z" /></svg>),
  mas: () => (<svg {...base}><path d="M12 5v14M5 12h14" /></svg>),
  varita: () => (<svg {...base}><path d="m15 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" /><path d="M4 20 14 10" /><path d="m19 13 .7 1.3L21 15l-1.3.7L19 17l-.7-1.3L17 15l1.3-.7z" /></svg>),
  telefono: () => (<svg {...base}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>),
  llave: () => (<svg {...base}><circle cx="7.5" cy="15.5" r="4.5" /><path d="m10.7 12.3 9.8-9.8M17 6l3 3M15 8l2 2" /></svg>),
  parte: () => (<svg {...base}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3h6v3H9z" /><path d="m9 13 2 2 4-4" /></svg>),
  producto: () => (<svg {...base}><path d="M9 3h6v3l2 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3z" /><path d="M7 12h10" /></svg>),
  camara: () => (<svg {...base}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.5" /></svg>),
  check: () => (<svg {...base}><path d="m5 12 5 5 9-10" /></svg>),
  factura: () => (<svg {...base}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6M9 16h3" /></svg>),
};
