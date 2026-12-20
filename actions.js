// =========================
// Map init
// =========================
const map = L.map('map', {
  zoomControl: true
}).setView([38.3, 25], 7);

// CARTO basemaps now need an API key (otherwise tiles show "API KEY REQUIRED").
// Using OpenStreetMap tiles, which need no key. To go back to CARTO's light style,
// get a free key at carto.com/basemaps/apikey and use:
// 'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png?key=YOUR_KEY'
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// =========================
// FontAwesome icons per category
// =========================
const faIcons = {
  1: 'fa-house',           // Κατοικίες και Ιστορικά Κτήρια
  2: 'fa-church',          // Θρησκευτικά Μνημεία
  3: 'fa-industry',        // Βιομηχανικά Κτήρια
  4: 'fa-landmark',        // Κτήρια Αρχιτεκτονικής/Ιστορικής Αξίας
  5: 'fa-graduation-cap',  // Εκπαιδευτικά Ιδρύματα
  6: 'fa-monument',        // Τόποι Μνήμης
  7: 'fa-briefcase-medical'// Δομές Υγείας
};

// Colors darkened to reach at least 3:1 contrast against the map (WCAG 1.4.11)
const iconColors = {
  1: '#348fad', 2: '#b07a33', 3: '#777373',
  4: '#df5656', 5: '#8e77ce', 6: '#7a7a52',
  7: '#3e9285'
};

// =========================
// Leaflet.divIcon factory
// =========================
function createFAIcon(cat) {
  const iconClass = faIcons[cat] || 'fa-map-marker-alt';
  const iconColor = iconColors[cat] || '#333';
  return L.divIcon({
    className: 'fa-icon-marker',
    html: `<i class="fas ${iconClass}" aria-hidden="true" style="font-size:22px;color:${iconColor};"></i>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -24]
  });
}

// =========================
/* State */
// =========================
let allMarkers = [];

// =========================
// Helpers
// =========================
function buildPopupHtml(p) {
  const safeName = (p.name ?? '').toString();
  const safeInfo = (p.info ?? '').toString();
  const safeUrl  = (p.url ?? '#').toString();
  const safeImg  = (p.image ?? '').toString();

  return `
    <div class="popup-card">
      ${safeImg ? `
        <img
          src="${safeImg}"
          alt="${safeName}"
          loading="lazy"
          decoding="async"
          width="240" height="180"
        />
      ` : ''}
      <strong>${safeName}</strong>
      ${safeInfo ? `<small>${safeInfo}</small>` : ''}
      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="more-link">
        Δείτε Περισσότερα...
      </a>
    </div>
  `;
}

function clearMarkers() {
  allMarkers.forEach(m => map.removeLayer(m));
  allMarkers = [];
}

// =========================
// Render points (optionally filtered)
// selectedCategory: string ("" for all)
// =========================
function showPoints(points, selectedCategory = "") {
  clearMarkers();

  const visiblePoints = selectedCategory
    ? points.filter(p => Array.isArray(p.cat) && p.cat.includes(Number(selectedCategory)))
    : points;

  const markersInThisBatch = [];

  visiblePoints.forEach(p => {
    const catNum = selectedCategory
      ? Number(selectedCategory)
      : (Array.isArray(p.cat) && p.cat.length ? p.cat[0] : null);

    const marker = L.marker(p.coords, { icon: createFAIcon(catNum), title: p.name });
    marker.bindPopup(buildPopupHtml(p), {
      maxWidth: 300,          
      keepInView: false,
      autoPan: true,
      autoPanPadding: [20, 20]
    });

    marker.addTo(map);
    // Accessible name for screen readers (WCAG 4.1.2)
    marker.getElement()?.setAttribute('aria-label', p.name);
    allMarkers.push(marker);
    markersInThisBatch.push(marker);
  });

  // Announce the filter result to screen readers (WCAG 4.1.3)
  const statusEl = document.getElementById('map-status');
  if (statusEl) {
    const opt = selectedCategory
      ? document.querySelector(`#category option[value="${selectedCategory}"]`)
      : null;
    const catName = opt ? `«${opt.textContent}»` : 'όλες τις κατηγορίες';
    statusEl.textContent = `Εμφανίζονται ${visiblePoints.length} μνημεία για ${catName}.`;
  }

  if (markersInThisBatch.length) {
    const grp = L.featureGroup(markersInThisBatch);
    map.fitBounds(grp.getBounds(), { padding: [30, 30] });
  }
}

// =========================
/* Data load & filter wiring */
// =========================
fetch('monuments.json', { cache: 'no-cache' })
  .then(r => r.json())
  .then(points => {
    showPoints(points);

    const catEl = document.getElementById('category');
    if (catEl) {
      catEl.addEventListener('change', function () {
        const sel = this.value || "";
        showPoints(points, sel);
      });
    }
  })
  .catch(err => console.error('Σφάλμα στο monuments.json:', err));
