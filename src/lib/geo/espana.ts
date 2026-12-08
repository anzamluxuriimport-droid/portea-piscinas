/** Provincias de España por los dos primeros dígitos del código postal (y del código INE del municipio). */
export const PROVINCIAS: Record<string, string> = {
  "01": "Álava", "02": "Albacete", "03": "Alicante", "04": "Almería", "05": "Ávila", "06": "Badajoz", "07": "Illes Balears",
  "08": "Barcelona", "09": "Burgos", "10": "Cáceres", "11": "Cádiz", "12": "Castellón", "13": "Ciudad Real", "14": "Córdoba",
  "15": "A Coruña", "16": "Cuenca", "17": "Girona", "18": "Granada", "19": "Guadalajara", "20": "Gipuzkoa", "21": "Huelva",
  "22": "Huesca", "23": "Jaén", "24": "León", "25": "Lleida", "26": "La Rioja", "27": "Lugo", "28": "Madrid", "29": "Málaga",
  "30": "Murcia", "31": "Navarra", "32": "Ourense", "33": "Asturias", "34": "Palencia", "35": "Las Palmas", "36": "Pontevedra",
  "37": "Salamanca", "38": "Santa Cruz de Tenerife", "39": "Cantabria", "40": "Segovia", "41": "Sevilla", "42": "Soria",
  "43": "Tarragona", "44": "Teruel", "45": "Toledo", "46": "Valencia", "47": "Valladolid", "48": "Bizkaia", "49": "Zamora",
  "50": "Zaragoza", "51": "Ceuta", "52": "Melilla",
};

const CCAA: [string, string[]][] = [
  ["Andalucía", ["04", "11", "14", "18", "21", "23", "29", "41"]],
  ["Aragón", ["22", "44", "50"]],
  ["Principado de Asturias", ["33"]],
  ["Illes Balears", ["07"]],
  ["Canarias", ["35", "38"]],
  ["Cantabria", ["39"]],
  ["Castilla y León", ["05", "09", "24", "34", "37", "40", "42", "47", "49"]],
  ["Castilla-La Mancha", ["02", "13", "16", "19", "45"]],
  ["Cataluña", ["08", "17", "25", "43"]],
  ["Comunitat Valenciana", ["03", "12", "46"]],
  ["Extremadura", ["06", "10"]],
  ["Galicia", ["15", "27", "32", "36"]],
  ["Comunidad de Madrid", ["28"]],
  ["Región de Murcia", ["30"]],
  ["Comunidad Foral de Navarra", ["31"]],
  ["País Vasco", ["01", "20", "48"]],
  ["La Rioja", ["26"]],
  ["Ceuta", ["51"]],
  ["Melilla", ["52"]],
];

/** Comunidad autónoma por código de provincia. */
export const COMUNIDADES: Record<string, string> = Object.fromEntries(CCAA.flatMap(([ca, ps]) => ps.map((p) => [p, ca])));

/** Provincia según el código postal (solo España, 5 cifras). */
export function provinciaDeCp(cp: string) {
  return /^\d{5}$/.test(cp) ? PROVINCIAS[cp.slice(0, 2)] ?? null : null;
}

const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const PROVINCIA_POR_NOMBRE = new Map(Object.entries(PROVINCIAS).map(([cod, n]) => [normal(n), cod]));
for (const [alias, cod] of [["araba", "01"], ["alava", "01"], ["alacant", "03"], ["baleares", "07"], ["islasbaleares", "07"], ["castello", "12"], ["coruna", "15"], ["lacoruna", "15"], ["guipuzcoa", "20"], ["gerona", "17"], ["lerida", "25"], ["orense", "32"], ["valencia", "46"], ["vizcaya", "48"], ["bizkaia", "48"], ["larioja", "26"], ["tenerife", "38"]] as const)
  PROVINCIA_POR_NOMBRE.set(alias, cod);

/**
 * Comunidad autónoma a partir de la provincia escrita y, si no se reconoce, del código postal.
 * Devuelve null fuera de España o si no se puede saber.
 */
export function comunidadDe(provincia: string | null | undefined, cp?: string | null) {
  const cod = (provincia && PROVINCIA_POR_NOMBRE.get(normal(provincia.split("/")[0]))) || (cp && /^\d{5}$/.test(cp) ? cp.slice(0, 2) : null);
  return (cod && COMUNIDADES[cod]) || null;
}
