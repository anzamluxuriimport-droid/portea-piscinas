/** Datos inventados de una empresa de mantenimiento de piscinas de la costa de Girona (demo y pruebas). */

export const CLIENTES = [
  { nombre: "Joan Puig i Serra", tipo: "PARTICULAR", telefono: "612 345 678", avisoPor: "WHATSAPP" },
  { nombre: "Comunitat Les Dunes", tipo: "COMUNIDAD", contacto: "Finques Costa Brava (Marta)", telefono: "972 111 222", email: "administracio@example.com", avisoPor: "EMAIL" },
  { nombre: "Hotel Mar Blau", tipo: "HOTEL", contacto: "Jordi, mantenimiento", telefono: "972 333 444", email: "manteniment@example.com", avisoPor: "EMAIL" },
  { nombre: "Anna Ferrer", tipo: "PARTICULAR", telefono: "633 222 111", avisoPor: "WHATSAPP" },
  { nombre: "Klaus Becker", tipo: "PARTICULAR", telefono: "+49 151 2345 6789", email: "k.becker@example.com", avisoPor: "EMAIL" },
  { nombre: "Comunidad Residencial Cala Rovira", tipo: "COMUNIDAD", contacto: "Presidente: Pere", telefono: "655 444 333", avisoPor: "WHATSAPP" },
  { nombre: "Càmping Els Pins", tipo: "HOTEL", contacto: "Recepción", telefono: "972 555 666", avisoPor: "EMAIL", email: "info@example.com" },
  { nombre: "Laura Soler", tipo: "PARTICULAR", telefono: "699 888 777", avisoPor: "WHATSAPP" },
] as const;

// [cliente, nombre, tipo, dirección, cp, municipio, lat, lng, m³, tratamiento, cuota, acceso, días por técnico (0 = Marc, 1 = Laia)]
export const PISCINAS: [number, string, string, string, string, string, number, number, number, string, number, string | null, [number, number][]][] = [
  [0, "Casa Puig", "PRIVADA", "Carrer del Pi 12", "17250", "Platja d'Aro", 41.8178, 3.0601, 45, "SAL", 85, "Llave en el buzón. Perro (Rocky), tranquilo.", [[0, 1], [0, 4]]],
  [1, "Les Dunes – grande", "COMUNITARIA", "Avinguda de s'Agaró 40", "17250", "Platja d'Aro", 41.8131, 3.0547, 180, "CLORO", 260, "Código puerta 4821", [[0, 1], [0, 3], [0, 5]]],
  [1, "Les Dunes – infantil", "COMUNITARIA", "Avinguda de s'Agaró 40", "17250", "Platja d'Aro", 41.8133, 3.055, 12, "CLORO", 60, "Código puerta 4821", [[0, 1], [0, 3], [0, 5]]],
  [2, "Hotel Mar Blau", "HOTEL", "Passeig del Mar 8", "17230", "Palamós", 41.8462, 3.1297, 320, "CLORO", 540, "Entrar por la puerta de servicio. Preguntar por Jordi.", [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6]]],
  [3, "Casa Ferrer", "PRIVADA", "Carrer de la Riera 5", "17210", "Calella de Palafrugell", 41.8853, 3.1806, 38, "CLORO", 75, null, [[1, 2]]],
  [4, "Villa Becker", "PRIVADA", "Urbanització Mas Pinell 22", "17255", "Begur", 41.9551, 3.2066, 60, "SAL", 110, "Llave en caja de seguridad, código 0909", [[1, 2], [1, 5]]],
  [5, "Cala Rovira", "COMUNITARIA", "Carrer de Cala Rovira 3", "17220", "Sant Feliu de Guíxols", 41.7866, 3.0391, 150, "CLORO", 230, "Pedir llave al conserje", [[0, 2], [0, 5]]],
  [6, "Càmping Els Pins – principal", "HOTEL", "Carretera de Palamós km 2", "17251", "Calonge", 41.8384, 3.0817, 260, "CLORO", 420, null, [[1, 1], [1, 4]]],
  [7, "Casa Soler", "PRIVADA", "Carrer de les Roses 17", "17252", "Sant Antoni de Calonge", 41.8471, 3.1012, 32, "OXIGENO", 70, "Avisar por WhatsApp 10 min antes", [[0, 4]]],
  [3, "Casa Ferrer – jacuzzi", "PRIVADA", "Carrer de la Riera 5", "17210", "Calella de Palafrugell", 41.8853, 3.1806, 2, "BROMO", 25, null, []],
];


export const EMPRESA_DEMO = {
  razonSocial: "Piscines Costa Brava SL (demo)", nif: "B17000006", direccion: "Carrer Indústria 4", codigoPostal: "17250",
  municipio: "Castell-Platja d'Aro", provincia: "Girona", telefono: "972 000 000", latitud: 41.8236, longitud: 3.0472,
} as const;

export const TECNICOS_DEMO = [
  { nombre: "Marc Vidal", telefono: "611 000 111", color: "#EE6A1F" },
  { nombre: "Laia Costa", telefono: "622 000 222", color: "#0E7490" },
] as const;

/** Precio de venta (sin IVA) de algunos productos habituales, por nombre. */
export const PRECIOS_DEMO: Record<string, number> = {};
