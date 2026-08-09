// Zones urbaines de la ville de Guelmim, utilisées pour situer visuellement
// la parcelle dessinée par le user et aider le fonctionnaire à juger de la
// compatibilité du projet avec la zone (agricole / résidentielle / économique).
//
// Coordonnées au format GeoJSON : [longitude, latitude]. Ce sont des zones
// rectangulaires simplifiées à but de démonstration ; à ajuster avec les
// vraies limites administratives si besoin.

export const ZONES = [
  {
    id: "agriculture",
    nom: "Zone agricole",
    couleur: "#5b8c3a",
    geojson: {
      type: "Polygon",
      coordinates: [
        [
          [-10.132, 28.962],
          [-10.082, 28.962],
          [-10.082, 29.012],
          [-10.132, 29.012],
          [-10.132, 28.962],
        ],
      ],
    },
  },
  {
    id: "villa",
    nom: "Zone résidentielle (villas)",
    couleur: "#b3873f",
    geojson: {
      type: "Polygon",
      coordinates: [
        [
          [-10.082, 28.962],
          [-10.032, 28.962],
          [-10.032, 29.012],
          [-10.082, 29.012],
          [-10.082, 28.962],
        ],
      ],
    },
  },
  {
    id: "economie",
    nom: "Zone économique / commerciale",
    couleur: "#2f5f7d",
    geojson: {
      type: "Polygon",
      coordinates: [
        [
          [-10.032, 28.962],
          [-9.982, 28.962],
          [-9.982, 29.012],
          [-10.032, 29.012],
          [-10.032, 28.962],
        ],
      ],
    },
  },
];

// Test "point dans un polygone" par ray casting (algorithme standard, precis
// suffisant pour des zones simples comme les nôtres).
function pointInPolygon([x, y], anneau) {
  let inside = false;
  for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
    const [xi, yi] = anneau[i];
    const [xj, yj] = anneau[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Centroïde approximatif d'un polygone (moyenne simple des sommets du
// contour extérieur) : suffisant pour situer une petite parcelle.
//
// Important : un anneau GeoJSON répète le premier point à la fin pour
// fermer la forme (ex: [A, B, C, A]). Si on l'inclut dans la moyenne, le
// premier point dessiné pèse deux fois plus que les autres et biaise le
// centre vers l'endroit où l'utilisateur a commencé à cliquer - d'où des
// détections de zone incorrectes/toujours identiques.
function centroid(anneau) {
  const sommetsUniques =
    anneau.length > 1 &&
    anneau[0][0] === anneau[anneau.length - 1][0] &&
    anneau[0][1] === anneau[anneau.length - 1][1]
      ? anneau.slice(0, -1)
      : anneau;

  const [sx, sy] = sommetsUniques.reduce(([ax, ay], [x, y]) => [ax + x, ay + y], [0, 0]);
  return [sx / sommetsUniques.length, sy / sommetsUniques.length];
}

/**
 * Détermine dans quelle zone (parmi ZONES) se trouve le centre d'une
 * parcelle GeoJSON Polygon. Retourne l'objet zone correspondant, ou `null`
 * si le centre ne tombe dans aucune zone connue.
 */
export function getZoneForParcelle(parcelle, zones = ZONES) {
  let p = parcelle;
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch {
      return null;
    }
  }
  if (!p || p.type !== "Polygon" || !p.coordinates?.[0]) {
    return null;
  }
  const centre = centroid(p.coordinates[0]);
  return zones.find((z) => pointInPolygon(centre, z.geojson.coordinates[0])) || null;
}
