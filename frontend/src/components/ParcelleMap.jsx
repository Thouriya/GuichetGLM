import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import "leaflet-draw";

// Corrige les icônes par défaut de Leaflet cassées par le bundler (Vite) :
// sans ça, les marqueurs par défaut affichent une image manquante.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: new URL("leaflet/dist/images/marker-icon-2x.png", import.meta.url).href,
  iconUrl: new URL("leaflet/dist/images/marker-icon.png", import.meta.url).href,
  shadowUrl: new URL("leaflet/dist/images/marker-shadow.png", import.meta.url).href,
});

// Vue par défaut centrée sur Guelmim (ville de référence du projet)
const DEFAULT_CENTER = [28.987, -10.057];
const DEFAULT_ZOOM = 12;

// Composant interne : affiche les zones urbaines (agriculture / villa /
// économie) en superposition colorée, avec une étiquette de nom au centre
// de chacune. Purement visuel, ne participe pas au dessin.
function ZonesOverlay({ zones }) {
  const map = useMap();

  useEffect(() => {
    if (!zones || zones.length === 0) return undefined;

    const layer = L.geoJSON(
      {
        type: "FeatureCollection",
        features: zones.map((z) => ({
          type: "Feature",
          properties: { nom: z.nom, couleur: z.couleur },
          geometry: z.geojson,
        })),
      },
      {
        style: (feature) => ({
          color: feature.properties.couleur,
          weight: 1.5,
          fillColor: feature.properties.couleur,
          fillOpacity: 0.18,
        }),
      }
    );

    layer.addTo(map);

    return () => {
      try {
        map.removeLayer(layer);
      } catch {
        /* déjà retiré */
      }
    };
  }, [map, zones]);

  return null;
}

// Composant interne : gère la barre d'outils de dessin (Leaflet.Draw) et/ou
// l'affichage en lecture seule d'un polygone déjà enregistré.
function DrawTool({ value, onChange, readOnly }) {
  const map = useMap();

  useEffect(() => {
    const drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    // Si une parcelle existe déjà, on l'affiche et on centre la carte dessus.
    // Style volontairement contrasté (trait pointillé sombre) pour rester
    // lisible par-dessus n'importe quelle couleur de zone en fond.
    if (value) {
      try {
        const geometry = typeof value === "string" ? JSON.parse(value) : value;
        const layer = L.geoJSON(geometry, {
          style: { color: "#1c1a17", weight: 3, dashArray: "6 4", fillOpacity: 0.05 },
        });
        layer.eachLayer((l) => drawnItems.addLayer(l));
        const bounds = drawnItems.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { maxZoom: 17, padding: [20, 20] });
        }
      } catch (err) {
        // Un GeoJSON invalide/corrompu ne doit jamais faire planter toute la
        // page : on log l'erreur et on continue avec une carte vide.
        console.error("Parcelle invalide, affichage ignoré :", err);
      }
    }

    // En lecture seule (ex: consultation d'une demande existante), pas de
    // barre d'outils de dessin.
    if (readOnly) {
      return () => {
        try {
          map.removeLayer(drawnItems);
        } catch {
          // La carte peut déjà être en cours de démontage.
        }
      };
    }

    const drawControl = new L.Control.Draw({
      position: "topright",
      draw: {
        polygon: {
          allowIntersection: false,
          showArea: true,
          shapeOptions: { color: "#8a6d3b" },
        },
        polyline: false,
        rectangle: false,
        circle: false,
        circlemarker: false,
        marker: false,
      },
      edit: {
        featureGroup: drawnItems,
        remove: true,
      },
    });
    map.addControl(drawControl);

    function emitGeojson() {
      const layers = drawnItems.getLayers();
      if (layers.length === 0) {
        onChange(null);
        return;
      }
      onChange(layers[layers.length - 1].toGeoJSON().geometry);
    }

    // On ne garde qu'un seul polygone à la fois : un nouveau dessin remplace
    // le précédent (plus simple à comprendre pour l'utilisateur).
    function handleCreated(e) {
      drawnItems.clearLayers();
      drawnItems.addLayer(e.layer);
      emitGeojson();
    }

    map.on(L.Draw.Event.CREATED, handleCreated);
    map.on(L.Draw.Event.EDITED, emitGeojson);
    map.on(L.Draw.Event.DELETED, emitGeojson);

    return () => {
      // La carte (ou le control) peut déjà avoir été détruite entre-temps
      // par un démontage rapide : chaque étape est protégée pour qu'une
      // erreur ici ne fasse jamais planter toute l'appli (page blanche).
      try {
        map.removeControl(drawControl);
      } catch {
        /* déjà retiré */
      }
      try {
        map.removeLayer(drawnItems);
      } catch {
        /* déjà retiré */
      }
      map.off(L.Draw.Event.CREATED, handleCreated);
      map.off(L.Draw.Event.EDITED, emitGeojson);
      map.off(L.Draw.Event.DELETED, emitGeojson);
    };
    // On ne réinitialise l'outil que si la carte ou le mode changent, pas à
    // chaque frappe de touche ailleurs dans le formulaire parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, readOnly]);

  return null;
}

/**
 * Carte pour dessiner (ou afficher) le contour de la parcelle d'un projet.
 *
 * - Mode saisie (readOnly=false) : affiche une barre d'outils "polygone" en
 *   haut à droite. À chaque dessin/modification/suppression, `onChange` est
 *   appelé avec soit un objet GeoJSON `{ type: "Polygon", coordinates: [...] }`,
 *   soit `null` si le polygone a été supprimé.
 * - Mode lecture (readOnly=true) : affiche simplement le polygone fourni
 *   dans `value`, sans outil de dessin.
 * - `zones` (optionnel) : tableau de zones urbaines (voir src/data/zones.js)
 *   affichées en superposition colorée avec leur nom, pour situer visuellement
 *   la parcelle par rapport aux zones agricole / villa / économique.
 */
export default function ParcelleMap({
  value = null,
  onChange,
  readOnly = false,
  height = 320,
  zones = null,
}) {
  return (
    <div className="parcelle-map" style={{ height }}>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {zones && <ZonesOverlay zones={zones} />}
        <DrawTool value={value} onChange={onChange} readOnly={readOnly} />
      </MapContainer>
    </div>
  );
}
