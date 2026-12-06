export interface PuneArea {
  name: string;
  labelHi: string;
  labelMr: string;
  lat: number;
  lng: number;
}

export const PUNE_AREAS: PuneArea[] = [
  { name: 'Kothrud', labelHi: 'कोथरूड', labelMr: 'कोथरूड', lat: 18.5074, lng: 73.8077 },
  { name: 'Hadapsar', labelHi: 'हडपसर', labelMr: 'हडपसर', lat: 18.5089, lng: 73.9260 },
  { name: 'Wakad', labelHi: 'वाकड', labelMr: 'वाकड', lat: 18.5987, lng: 73.7688 },
  { name: 'Baner', labelHi: 'बाणेर', labelMr: 'बाणेर', lat: 18.5590, lng: 73.7868 },
  { name: 'Hinjewadi', labelHi: 'हिंजवडी', labelMr: 'हिंजवडी', lat: 18.5913, lng: 73.7389 },
  { name: 'Pimpri', labelHi: 'पिंपरी', labelMr: 'पिंपरी', lat: 18.6298, lng: 73.7997 },
  { name: 'Chinchwad', labelHi: 'चिंचवड', labelMr: 'चिंचवड', lat: 18.6279, lng: 73.7831 },
  { name: 'Katraj', labelHi: 'कात्रज', labelMr: 'कात्रज', lat: 18.4575, lng: 73.8508 },
  { name: 'Viman Nagar', labelHi: 'विमान नगर', labelMr: 'विमान नगर', lat: 18.5679, lng: 73.9143 },
  { name: 'Shivajinagar', labelHi: 'शिवाजीनगर', labelMr: 'शिवाजीनगर', lat: 18.5308, lng: 73.8475 },
  { name: 'Kharadi', labelHi: 'खराडी', labelMr: 'खराडी', lat: 18.5515, lng: 73.9410 },
  { name: 'Aundh', labelHi: 'औंध', labelMr: 'औंध', lat: 18.5580, lng: 73.8075 },
];

export function findPuneArea(name?: string | null): PuneArea | undefined {
  if (!name) return undefined;
  const lower = name.trim().toLowerCase();
  return PUNE_AREAS.find(
    (a) =>
      a.name.toLowerCase() === lower ||
      a.name.toLowerCase().includes(lower) ||
      lower.includes(a.name.toLowerCase())
  );
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  return 6371 * c;
}
