/**
 * Location Service - Re-export from hereMapsService
 * This maintains compatibility with existing components
 * while using the complete HERE Maps integration
 */

export {
  getPlacePredictions,
  getPlaceDetails,
  parseLocationData,
  calculateRoadDistance,
  getCurrentLocation,
  reverseGeocode,
  getRoutePolyline,
  calculateDistanceToRoute,
  checkRouteCompatibility,
} from './hereMapsService';

export type { LocationData, PlacePrediction, RoutePolyline } from './hereMapsService';
