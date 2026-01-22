/**
 * HERE Maps Service - Complete Integration
 *
 * APIs Used:
 * 1. Geocoding & Search API - For location autocomplete (cities, areas, places)
 * 2. Routing API - For real road distance and route polylines
 * 3. Reverse Geocoding API - For converting GPS coordinates to addresses
 */

import axios from 'axios';
import * as Location from 'expo-location';
import Constants from 'expo-constants';

const HERE_MAPS_API_KEY = Constants.expoConfig?.extra?.hereMapsApiKey || '';
const AUTOSUGGEST_URL = 'https://autosuggest.search.hereapi.com/v1/autosuggest';
const ROUTING_API_URL = 'https://router.hereapi.com/v8/routes';
const REVERSE_GEOCODE_URL = 'https://revgeocode.search.hereapi.com/v1/revgeocode';

// Configure axios with timeout for all HERE Maps API calls
const hereMapsClient = axios.create({
  timeout: 10000, // 10 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface LocationData {
  address: string;
  latitude: number;
  longitude: number;
  placeId: string;
  shortName: string;
}

export interface PlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  _rawData?: any; // Store HERE Maps raw data
}

export interface RoutePolyline {
  points: { lat: number; lng: number }[];
  distanceMeters: number;
  durationSeconds: number;
}

/**
 * Get autocomplete predictions using HERE Maps Autosuggest API
 * Returns cities, areas, and places dynamically from HERE Maps
 */
export async function getPlacePredictions(input: string): Promise<PlacePrediction[]> {
  if (!HERE_MAPS_API_KEY) {
    console.error('HERE Maps API key is not configured');
    return [];
  }

  if (!input || input.trim().length < 2) {
    return [];
  }

  try {
    const response = await hereMapsClient.get(AUTOSUGGEST_URL, {
      params: {
        q: input.trim(),
        apiKey: HERE_MAPS_API_KEY,
        at: '14.6928,-17.4467', // Center on Dakar, Senegal
        in: 'countryCode:SEN', // Restrict to Senegal
        lang: 'fr',
        limit: 15,
        // Include all location types for maximum coverage
        resultType: 'city,locality,district,administrativeArea,street,place,address',
      },
    });

    if (response.data && response.data.items) {
      return response.data.items.map((item: any) => {
        const address = item.address || {};
        const title = item.title || address.label || '';

        // Build detailed subtitle with district, city, and region
        const subtitleParts = [];
        if (address.district && address.district !== title) {
          subtitleParts.push(address.district);
        }
        if (address.city && address.city !== title) {
          subtitleParts.push(address.city);
        }
        if (address.county && address.county !== title && address.county !== address.city) {
          subtitleParts.push(address.county);
        }
        if (address.state && !subtitleParts.includes(address.state)) {
          subtitleParts.push(address.state);
        }

        const subtitle =
          subtitleParts.length > 0 ? subtitleParts.join(', ') : address.countryName || '';

        return {
          description: title,
          place_id: item.id,
          structured_formatting: {
            main_text: title,
            secondary_text: subtitle,
          },
          _rawData: item,
        };
      });
    }

    return [];
  } catch (error) {
    console.error('Error fetching place predictions from HERE Maps:', error);
    return [];
  }
}

/**
 * Get location details from HERE Maps data
 */
export async function getPlaceDetails(
  placeId: string,
  rawData?: any
): Promise<LocationData | null> {
  if (rawData && rawData.position) {
    const position = rawData.position;
    const address = rawData.address || {};

    return {
      address: rawData.title || address.label || '',
      latitude: position.lat,
      longitude: position.lng,
      placeId: placeId,
      shortName: rawData.title || address.city || address.label || '',
    };
  }

  return null;
}

/**
 * Parse location data from prediction and details
 */
export function parseLocationData(
  prediction: PlacePrediction,
  details: LocationData
): LocationData {
  return {
    address: details.address,
    latitude: details.latitude,
    longitude: details.longitude,
    placeId: details.placeId,
    shortName: prediction.structured_formatting.main_text,
  };
}

/**
 * Get user's current location using device GPS
 * Requires location permissions
 */
export async function getCurrentLocation(): Promise<{
  latitude: number;
  longitude: number;
} | null> {
  try {
    // Request location permissions
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      console.error('Location permission denied by user');
      return null;
    }

    // Get current position with timeout
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 5000, // 5 seconds timeout
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (error: any) {
    // Provide more detailed error logging
    if (error?.code === 2) {
      console.error('GPS error: Position unavailable (common in web browsers/simulators)');
    } else if (error?.code === 3) {
      console.error('GPS error: Timeout while getting location');
    } else if (error?.code === 1) {
      console.error('GPS error: Permission denied');
    } else {
      console.error('Error getting current location:', error);
    }
    return null;
  }
}

/**
 * Reverse geocode coordinates to get address using HERE Maps
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<LocationData | null> {
  if (!HERE_MAPS_API_KEY) {
    console.error('HERE Maps API key is not configured');
    return null;
  }

  try {
    const response = await hereMapsClient.get(REVERSE_GEOCODE_URL, {
      params: {
        at: `${latitude},${longitude}`,
        apiKey: HERE_MAPS_API_KEY,
        lang: 'fr',
      },
    });

    if (response.data && response.data.items && response.data.items.length > 0) {
      const item = response.data.items[0];
      const address = item.address || {};

      return {
        address: item.title || address.label || '',
        latitude: latitude,
        longitude: longitude,
        placeId: `current_${latitude}_${longitude}`,
        shortName: address.city || address.district || 'Ma position',
      };
    }

    return null;
  } catch (error) {
    console.error('Error reverse geocoding with HERE Maps:', error);
    return null;
  }
}

/**
 * Calculate road distance using HERE Routing API
 */
export async function calculateRoadDistance(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<number | null> {
  if (!HERE_MAPS_API_KEY) {
    console.error('HERE Maps API key is not configured');
    return null;
  }

  try {
    const response = await hereMapsClient.get(ROUTING_API_URL, {
      params: {
        transportMode: 'car',
        origin: `${originLat},${originLng}`,
        destination: `${destLat},${destLng}`,
        return: 'summary',
        apiKey: HERE_MAPS_API_KEY,
      },
    });

    if (response.data && response.data.routes && response.data.routes.length > 0) {
      const distanceMeters = response.data.routes[0].sections[0].summary.length;
      const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;
      return distanceKm;
    }

    return null;
  } catch (error) {
    console.error('Error calculating road distance:', error);
    return null;
  }
}

/**
 * Get route polyline from HERE Routing API
 * Returns detailed route with coordinates for matching passengers
 */
export async function getRoutePolyline(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<RoutePolyline | null> {
  if (!HERE_MAPS_API_KEY) {
    console.error('HERE Maps API key is not configured');
    return null;
  }

  try {
    const response = await hereMapsClient.get(ROUTING_API_URL, {
      params: {
        transportMode: 'car',
        origin: `${originLat},${originLng}`,
        destination: `${destLat},${destLng}`,
        return: 'polyline,summary',
        apiKey: HERE_MAPS_API_KEY,
      },
    });

    if (response.data && response.data.routes && response.data.routes.length > 0) {
      const route = response.data.routes[0];
      const section = route.sections[0];

      // Decode polyline to array of coordinates
      const polylineString = section.polyline;
      const points = decodePolyline(polylineString);

      return {
        points,
        distanceMeters: section.summary.length,
        durationSeconds: section.summary.duration,
      };
    }

    return null;
  } catch (error) {
    console.error('Error getting route polyline:', error);
    return null;
  }
}

/**
 * Decode HERE Maps flexible polyline format
 * Simplified version - decodes lat/lng pairs
 */
function decodePolyline(encoded: string): { lat: number; lng: number }[] {
  const coordinates: { lat: number; lng: number }[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte;

    // Decode latitude
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    result = 0;
    shift = 0;

    // Decode longitude
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    coordinates.push({
      lat: lat / 1e5,
      lng: lng / 1e5,
    });
  }

  return coordinates;
}

/**
 * Calculate minimum distance from a point to a route polyline
 * Uses perpendicular distance to each route segment
 */
export function calculateDistanceToRoute(
  point: { lat: number; lng: number },
  routePoints: { lat: number; lng: number }[]
): number {
  let minDistance = Infinity;

  // Check distance to each segment of the route
  for (let i = 0; i < routePoints.length - 1; i++) {
    const segmentStart = routePoints[i];
    const segmentEnd = routePoints[i + 1];

    const distance = pointToSegmentDistance(point, segmentStart, segmentEnd);
    minDistance = Math.min(minDistance, distance);
  }

  return minDistance;
}

/**
 * Calculate perpendicular distance from point to line segment
 * Returns distance in kilometers
 */
function pointToSegmentDistance(
  point: { lat: number; lng: number },
  segmentStart: { lat: number; lng: number },
  segmentEnd: { lat: number; lng: number }
): number {
  // Convert to radians
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  // Calculate distances
  const x1 = toRad(segmentStart.lng);
  const y1 = toRad(segmentStart.lat);
  const x2 = toRad(segmentEnd.lng);
  const y2 = toRad(segmentEnd.lat);
  const x0 = toRad(point.lng);
  const y0 = toRad(point.lat);

  // Simplified Haversine for short distances
  const dx = x2 - x1;
  const dy = y2 - y1;
  const segmentLength = Math.sqrt(dx * dx + dy * dy);

  if (segmentLength === 0) {
    // Segment is a point
    return haversineDistance(point, segmentStart);
  }

  // Calculate projection
  const t = Math.max(
    0,
    Math.min(1, ((x0 - x1) * dx + (y0 - y1) * dy) / (segmentLength * segmentLength))
  );

  const projectionLng = (x1 + t * dx) * (180 / Math.PI);
  const projectionLat = (y1 + t * dy) * (180 / Math.PI);

  return haversineDistance(point, { lat: projectionLat, lng: projectionLng });
}

/**
 * Calculate Haversine distance between two points
 * Returns distance in kilometers
 * Exported for use in search functionality
 */
export function haversineDistance(
  point1: { lat: number; lng: number },
  point2: { lat: number; lng: number }
): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(point2.lat - point1.lat);
  const dLng = toRad(point2.lng - point1.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) *
      Math.cos(toRad(point2.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Check if passenger destination is compatible with driver route
 * Returns distance from route in km (or null if too far)
 */
export async function checkRouteCompatibility(
  driverOrigin: { lat: number; lng: number },
  driverDest: { lat: number; lng: number },
  passengerDest: { lat: number; lng: number },
  toleranceKm: number = 15
): Promise<{ compatible: boolean; distanceFromRoute: number } | null> {
  // Get driver's route polyline
  const route = await getRoutePolyline(
    driverOrigin.lat,
    driverOrigin.lng,
    driverDest.lat,
    driverDest.lng
  );

  if (!route) {
    return null;
  }

  // Calculate distance from passenger destination to driver's route
  const distanceFromRoute = calculateDistanceToRoute(passengerDest, route.points);

  return {
    compatible: distanceFromRoute <= toleranceKm,
    distanceFromRoute: Math.round(distanceFromRoute * 10) / 10,
  };
}
