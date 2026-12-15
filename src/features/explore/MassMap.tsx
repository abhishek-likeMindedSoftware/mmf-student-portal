import L from 'leaflet';
import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import type { InstitutionMapItemDto } from '@shared';

const icon = (offer: boolean, selected: boolean) => L.divIcon({
  className: '',
  html: `<span class="mmf-pin-marker ${offer ? 'offer' : ''} ${selected ? 'selected' : ''}"><i class="bi bi-${offer ? 'star-fill' : 'geo-alt-fill'}"></i></span>`,
  iconSize: [32, 32], iconAnchor: [16, 30],
});

interface Props { items: InstitutionMapItemDto[]; selected: string | null; onSelect: (slug: string) => void; onClear?: () => void; height?: number; zoom?: number }

/** Glides to the selected college and clears the selection when the empty map is clicked. */
function Behaviour({ items, selected, onClear }: Pick<Props, 'items' | 'selected' | 'onClear'>) {
  const map = useMap();
  useMapEvents({ click: () => onClear?.() });
  useEffect(() => {
    const target = items.find(i => i.slug === selected);
    if (target) map.flyTo([target.latitude - 0.1, target.longitude], Math.max(map.getZoom(), 9), { duration: 0.6 });
    // Only a new selection moves the map; filtering the list must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, map]);
  return null;
}

export function MassMap({ items, selected, onSelect, onClear, height = 420, zoom = 8 }: Props) {
  const center = useMemo<[number, number]>(() => (items.length === 1 ? [items[0].latitude, items[0].longitude] : [42.2, -71.9]), [items]);
  return (
    <MapContainer center={center} zoom={items.length === 1 ? 11 : zoom} style={{ height, width: '100%' }} className="rounded border" scrollWheelZoom={false} aria-label="Map of Massachusetts colleges">
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Behaviour items={items} selected={selected} onClear={onClear} />
      {items.map(i => (
        <Marker key={i.slug} position={[i.latitude, i.longitude]} icon={icon(i.hasOffer, selected === i.slug)} eventHandlers={{ click: () => onSelect(i.slug) }} keyboard={false}>
          <Tooltip>{i.shortName}{i.hasOffer ? ' (offer)' : ''}</Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}
