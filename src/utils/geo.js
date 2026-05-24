'use strict';

const EARTH_RADIUS_M = 6371000;

const toRad = (deg) => (deg * Math.PI) / 180;

/** Haversine distance in meters between two WGS84 points. */
const distanceMeters = (lat1, lng1, lat2, lng2) => {
  const latRad = toRad(lat1);
  const lngRad = toRad(lng1);
  const rLat = toRad(lat2);
  const rLng = toRad(lng2);
  const dLat = rLat - latRad;
  const dLng = rLng - lngRad;
  const a =
    Math.sin(dLat / 2) ** 2
    + Math.cos(latRad) * Math.cos(rLat) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Sequelize WHERE fragment: tasks/reports with lat/lng within radius (meters).
 * @param {object} sequelize
 * @param {{ lat: number, lng: number, radiusM: number, tableAlias?: string }} opts
 */
const withinRadiusLiteral = (sequelize, { lat, lng, radiusM, tableAlias = 'Task' }) => {
  const latN = Number(lat);
  const lngN = Number(lng);
  const radiusN = Number(radiusM);
  const latCol = `"${tableAlias}"."latitude"`;
  const lngCol = `"${tableAlias}"."longitude"`;

  return sequelize.where(
    sequelize.literal(`(
      ${latCol} IS NOT NULL AND ${lngCol} IS NOT NULL AND (
        ${EARTH_RADIUS_M} * 2 * ASIN(LEAST(1, SQRT(
          POWER(SIN((RADIANS(${latCol}) - RADIANS(${latN})) / 2), 2) +
          COS(RADIANS(${latN})) * COS(RADIANS(${latCol})) *
          POWER(SIN((RADIANS(${lngCol}) - RADIANS(${lngN})) / 2), 2)
        )))
      ) <= ${radiusN}
    )`),
    true,
  );
};

const parseCoordPair = (latitude, longitude) => {
  const hasLat = latitude !== undefined && latitude !== null && latitude !== '';
  const hasLng = longitude !== undefined && longitude !== null && longitude !== '';
  if (hasLat !== hasLng) {
    return { error: 'latitude and longitude must both be provided or both omitted' };
  }
  if (!hasLat) return { lat: null, lng: null };
  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return { error: 'Invalid latitude or longitude' };
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { error: 'Latitude or longitude out of range' };
  }
  return { lat, lng };
};

module.exports = {
  EARTH_RADIUS_M,
  distanceMeters,
  withinRadiusLiteral,
  parseCoordPair,
};
