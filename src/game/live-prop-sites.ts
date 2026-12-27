import type { LivePropSite } from './live-props';
import type { RegionId } from './region-ids';

/**
 * Where each district's live props stand: x and z of the middle, the ground under it, and the way its front faces.
 * Backs are against a wall, clear of the ways through, the hills and the spawns; live-prop-sites.test.ts holds them to it.
 */
export const LIVE_PROP_SITES: Partial<Record<RegionId, readonly LivePropSite[]>> = {
  'chinatown': [
    // smith-street
    { kind: 'gas', x: -24.9, y: 0, z: 110.73, yaw: 0 },
    { kind: 'gas', x: -24.48, y: 0, z: 110.73, yaw: 0 },
    { kind: 'gas', x: -17.2, y: 0, z: 73.53, yaw: 0 },
    { kind: 'gas', x: -16.78, y: 0, z: 73.53, yaw: 0 },
    { kind: 'rice', x: -17.2, y: 0, z: 86.28, yaw: 3.14 },
    { kind: 'flour', x: -25.6, y: 0, z: 73.68, yaw: 0 },
    { kind: 'drum', x: -25.6, y: 0, z: 86.34, yaw: 3.14 },
    { kind: 'gas', x: -31.2, y: 0, z: 110.73, yaw: 0 },
    { kind: 'gas', x: -30.78, y: 0, z: 110.73, yaw: 0 },
    // chinatown-complex
    { kind: 'gas', x: -131.06, y: 0, z: -13.4, yaw: 1.57 },
    { kind: 'gas', x: -131.06, y: 0, z: -13.82, yaw: 1.57 },
    { kind: 'extinguisher', x: -131.2, y: 0, z: -42.8, yaw: 1.57 },
    { kind: 'gas', x: -133.6, y: 0, z: -44.44, yaw: 3.14 },
    { kind: 'gas', x: -134.02, y: 0, z: -44.44, yaw: 3.14 },
    { kind: 'rice', x: -109.12, y: 0, z: -23.2, yaw: -1.57 },
    { kind: 'flour', x: -109.08, y: 0, z: -44.9, yaw: -1.57 },
    { kind: 'drum', x: -136.43, y: 0, z: 20.9, yaw: 1.57 },
    { kind: 'gas', x: -131.06, y: 0, z: -30.2, yaw: 1.57 },
    { kind: 'gas', x: -131.06, y: 0, z: -30.62, yaw: 1.57 },
  ],
  'queenstown': [
    // queenstown-green
    { kind: 'gas', x: -166.5, y: 0, z: 50.73, yaw: 0 },
    { kind: 'gas', x: -166.08, y: 0, z: 50.73, yaw: 0 },
    { kind: 'extinguisher', x: -157.4, y: 0, z: 50.6, yaw: 0 },
    { kind: 'gas', x: -154.6, y: 0, z: 50.73, yaw: 0 },
    { kind: 'gas', x: -154.18, y: 0, z: 50.73, yaw: 0 },
    { kind: 'rice', x: -218.3, y: 0, z: 51.92, yaw: 0 },
    { kind: 'flour', x: -167.2, y: 0, z: 64.02, yaw: 3.14 },
    { kind: 'drum', x: -156.7, y: 0, z: 64.04, yaw: 3.14 },
    { kind: 'gas', x: -235.61, y: 0, z: 57.9, yaw: 1.57 },
    { kind: 'gas', x: -235.61, y: 0, z: 57.48, yaw: 1.57 },
  ],
  'little-india': [
    // little-india-tekka
    { kind: 'turmeric', x: -170.1, y: 0, z: 77.19, yaw: 3.14 },
    { kind: 'gas', x: -170.1, y: 0, z: 114.73, yaw: 0 },
    { kind: 'chilli', x: -160.81, y: 0, z: 88.8, yaw: -1.57 },
    { kind: 'extinguisher', x: -164.9, y: 0, z: 79, yaw: 1.57 },
    { kind: 'rice', x: -179.08, y: 0, z: 103.5, yaw: 1.57 },
    { kind: 'turmeric', x: -175.31, y: 0, z: 81.1, yaw: -1.57 },
    { kind: 'gas', x: -166.6, y: 0, z: 109.27, yaw: 3.14 },
    { kind: 'gas', x: -167.02, y: 0, z: 109.27, yaw: 3.14 },
    { kind: 'drum', x: -173.6, y: 0, z: 109.14, yaw: 3.14 },
    // little-india-lanes
    { kind: 'turmeric', x: -60.6, y: 0, z: 122.57, yaw: 0 },
    { kind: 'gas', x: -62.16, y: 0, z: 94.3, yaw: 1.57 },
    { kind: 'chilli', x: -47.3, y: 0, z: 65.43, yaw: 3.14 },
    { kind: 'extinguisher', x: -43.7, y: 0, z: 94.3, yaw: -1.57 },
    { kind: 'turmeric', x: -66.9, y: 0, z: 122.57, yaw: 0 },
    { kind: 'gas', x: -48, y: 0, z: 84.18, yaw: 0 },
    { kind: 'gas', x: -47.58, y: 0, z: 84.18, yaw: 0 },
    { kind: 'drum', x: -59.2, y: 0, z: 103.42, yaw: 3.14 },
  ],
  'katong-joo-chiat': [
    // katong-food-centre
    { kind: 'gas', x: -158.3, y: 0, z: -4.84, yaw: 3.14 },
    { kind: 'gas', x: -158.72, y: 0, z: -4.84, yaw: 3.14 },
    { kind: 'extinguisher', x: -152.64, y: 0, z: -12.3, yaw: 1.57 },
    { kind: 'gas', x: -152.51, y: 0, z: -9.5, yaw: 1.57 },
    { kind: 'gas', x: -152.51, y: 0, z: -9.92, yaw: 1.57 },
    { kind: 'rice', x: -188.4, y: 0, z: -6.48, yaw: 0 },
    { kind: 'flour', x: -189.1, y: 0, z: 10.52, yaw: 3.14 },
    { kind: 'drum', x: -167.14, y: 0, z: -17.9, yaw: 1.57 },
  ],
  'tampines': [
    // tampines-market
    { kind: 'gas', x: -78.6, y: 0, z: -35.77, yaw: 0 },
    { kind: 'gas', x: -78.18, y: 0, z: -35.77, yaw: 0 },
    { kind: 'extinguisher', x: -77.6, y: 0, z: 8.2, yaw: -1.57 },
    { kind: 'gas', x: -84.23, y: 0, z: -38.7, yaw: -1.57 },
    { kind: 'gas', x: -84.23, y: 0, z: -38.28, yaw: -1.57 },
    { kind: 'rice', x: -90.5, y: 0, z: -9.62, yaw: 3.14 },
    { kind: 'flour', x: -75.62, y: 0, z: -41.5, yaw: 1.57 },
    { kind: 'drum', x: -81.4, y: 0, z: -44.37, yaw: 3.14 },
    { kind: 'gas', x: -82.27, y: 0, z: 8.2, yaw: 1.57 },
    { kind: 'gas', x: -82.27, y: 0, z: 7.78, yaw: 1.57 },
  ],
  'toa-payoh': [
    // toa-payoh-market
    { kind: 'gas', x: 183.8, y: 0, z: -167.04, yaw: 3.14 },
    { kind: 'gas', x: 183.38, y: 0, z: -167.04, yaw: 3.14 },
    { kind: 'extinguisher', x: 179.6, y: 0, z: -166.9, yaw: 3.14 },
    { kind: 'gas', x: 176.8, y: 0, z: -167.04, yaw: 3.14 },
    { kind: 'gas', x: 176.38, y: 0, z: -167.04, yaw: 3.14 },
    { kind: 'rice', x: 181, y: 0, z: -181.48, yaw: 0 },
    { kind: 'flour', x: 190.1, y: 0, z: -174.82, yaw: 0 },
    { kind: 'drum', x: 188, y: 0, z: -181.53, yaw: 0 },
    { kind: 'gas', x: 190.8, y: 0, z: -167.04, yaw: 3.14 },
    { kind: 'gas', x: 190.38, y: 0, z: -167.04, yaw: 3.14 },
  ],
  'yishun': [
    // yishun-chong-pang
    { kind: 'gas', x: -190.3, y: 0, z: -176.99, yaw: 3.14 },
    { kind: 'gas', x: -190.72, y: 0, z: -176.99, yaw: 3.14 },
    { kind: 'extinguisher', x: -187.5, y: 0, z: -176.85, yaw: 3.14 },
    { kind: 'rice', x: -199.4, y: 0, z: -182.02, yaw: 3.14 },
    { kind: 'drum', x: -180.5, y: 0, z: -190.03, yaw: 0 },
    { kind: 'gas', x: -184, y: 0, z: -176.99, yaw: 3.14 },
    { kind: 'gas', x: -184.42, y: 0, z: -176.99, yaw: 3.14 },
  ],
  'punggol': [
    // punggol-hawker
    { kind: 'rice', x: -79.38, y: 0, z: 92.9, yaw: 1.57 },
    { kind: 'flour', x: -60.58, y: 0, z: 92.9, yaw: -1.57 },
    { kind: 'drum', x: -3.87, y: 0, z: 99.9, yaw: -1.57 },
    { kind: 'gas', x: -79.56, y: 0, z: 101.3, yaw: 1.57 },
    { kind: 'gas', x: -79.56, y: 0, z: 100.88, yaw: 1.57 },
  ],
  'geylang': [
    // geylang-serai
    { kind: 'turmeric', x: 223.1, y: 0, z: 1.69, yaw: 3.14 },
    { kind: 'gas', x: 223.1, y: 0, z: -11.77, yaw: 0 },
    { kind: 'chilli', x: 209.1, y: 0, z: -51.79, yaw: 0 },
    { kind: 'extinguisher', x: 179, y: 0, z: 1.9, yaw: 3.14 },
    { kind: 'rice', x: 195.1, y: 0, z: -41.12, yaw: 3.14 },
    { kind: 'turmeric', x: 179, y: 0, z: -11.69, yaw: 0 },
    { kind: 'gas', x: 213.3, y: 0, z: -46.07, yaw: 0 },
    { kind: 'gas', x: 213.72, y: 0, z: -46.07, yaw: 0 },
    { kind: 'drum', x: 177.43, y: 0, z: 4.4, yaw: -1.57 },
  ],
  'upper-thomson': [
    // thomson-crossing
    { kind: 'gas', x: -13.93, y: 0, z: -50.5, yaw: -1.57 },
    { kind: 'gas', x: -13.93, y: 0, z: -50.08, yaw: -1.57 },
    { kind: 'extinguisher', x: -2.7, y: 0, z: -52.05, yaw: 0 },
    { kind: 'gas', x: -2.7, y: 0, z: -42.08, yaw: 3.14 },
    { kind: 'gas', x: -3.12, y: 0, z: -42.08, yaw: 3.14 },
    { kind: 'rice', x: -9.7, y: 0, z: -42.27, yaw: 3.14 },
    { kind: 'flour', x: 5, y: 0, z: -41.78, yaw: 3.14 },
    { kind: 'drum', x: 5, y: 0, z: -54.96, yaw: 3.14 },
    { kind: 'gas', x: -14.23, y: 0, z: -56.8, yaw: -1.57 },
    { kind: 'gas', x: -14.23, y: 0, z: -56.38, yaw: -1.57 },
  ],
  'changi': [
    // changi-village
    { kind: 'gas', x: -33.1, y: 0, z: -157.03, yaw: 3.14 },
    { kind: 'gas', x: -33.52, y: 0, z: -157.03, yaw: 3.14 },
    { kind: 'extinguisher', x: -45.6, y: 0, z: -155.7, yaw: 1.57 },
    { kind: 'gas', x: -24.67, y: 0, z: -155.7, yaw: 1.57 },
    { kind: 'gas', x: -24.67, y: 0, z: -156.12, yaw: 1.57 },
    { kind: 'rice', x: -33.1, y: 0, z: -174.78, yaw: 0 },
    { kind: 'flour', x: -47.1, y: 0, z: -174.82, yaw: 0 },
    { kind: 'drum', x: -52, y: 0, z: -157.16, yaw: 3.14 },
    { kind: 'gas', x: -47.1, y: 0, z: -152.97, yaw: 0 },
    { kind: 'gas', x: -46.68, y: 0, z: -152.97, yaw: 0 },
  ],
  'bukit-timah': [
    // timah-beauty-world
    { kind: 'gas', x: -104.6, y: 0, z: 50.23, yaw: 0 },
    { kind: 'gas', x: -104.18, y: 0, z: 50.23, yaw: 0 },
    { kind: 'extinguisher', x: -91.7, y: 0, z: 55.3, yaw: -1.57 },
    { kind: 'gas', x: -86.97, y: 0, z: 55.3, yaw: 1.57 },
    { kind: 'gas', x: -86.97, y: 0, z: 54.88, yaw: 1.57 },
    { kind: 'rice', x: -67.22, y: 0, z: 58.8, yaw: -1.57 },
    { kind: 'flour', x: -99.7, y: 0, z: 66.92, yaw: 3.14 },
    { kind: 'drum', x: -43, y: 0, z: 66.64, yaw: 3.14 },
    { kind: 'gas', x: -99.78, y: 0, z: 46.2, yaw: -1.57 },
    { kind: 'gas', x: -99.78, y: 0, z: 46.62, yaw: -1.57 },
  ],
  'raffles-place': [
    // raffles-boat-quay
    { kind: 'gas', x: -165.1, y: 0, z: -66.12, yaw: 0 },
    { kind: 'gas', x: -164.68, y: 0, z: -66.12, yaw: 0 },
    { kind: 'extinguisher', x: -167.11, y: 0, z: -68, yaw: -1.57 },
    { kind: 'gas', x: -167.39, y: 0, z: -72.2, yaw: -1.57 },
    { kind: 'gas', x: -167.39, y: 0, z: -71.78, yaw: -1.57 },
    { kind: 'rice', x: -158.1, y: 0, z: -66.18, yaw: 0 },
  ],
  'woodlands': [
    // woodlands-marsiling
    { kind: 'gas', x: -116.1, y: 0, z: 26.77, yaw: 3.14 },
    { kind: 'gas', x: -116.52, y: 0, z: 26.77, yaw: 3.14 },
    { kind: 'extinguisher', x: -119.6, y: 0, z: 26.9, yaw: 3.14 },
    { kind: 'gas', x: -118.9, y: 0, z: -14.57, yaw: 0 },
    { kind: 'gas', x: -118.48, y: 0, z: -14.57, yaw: 0 },
    { kind: 'rice', x: -125.58, y: 0, z: 19.1, yaw: 1.57 },
    { kind: 'flour', x: -111.9, y: 0, z: -14.42, yaw: 0 },
    { kind: 'drum', x: -109.8, y: 0, z: 26.93, yaw: 3.14 },
    { kind: 'gas', x: -123.1, y: 0, z: 26.77, yaw: 3.14 },
    { kind: 'gas', x: -123.52, y: 0, z: 26.77, yaw: 3.14 },
  ],
  'kampong-glam': [
    // kampong-bazaar
    { kind: 'turmeric', x: 144.81, y: 0, z: -58.9, yaw: 1.57 },
    { kind: 'gas', x: 159.13, y: 0, z: -55.4, yaw: -1.57 },
    { kind: 'chilli', x: 144.81, y: 0, z: -133.8, yaw: 1.57 },
    { kind: 'extinguisher', x: 159.26, y: 0, z: -52.6, yaw: -1.57 },
    { kind: 'rice', x: 144.92, y: 0, z: -85.5, yaw: 1.57 },
    { kind: 'turmeric', x: 163.19, y: 0, z: -138.7, yaw: -1.57 },
    { kind: 'gas', x: 163.27, y: 0, z: -128.9, yaw: -1.57 },
    { kind: 'gas', x: 163.27, y: 0, z: -128.48, yaw: -1.57 },
    { kind: 'drum', x: 160.07, y: 0, z: -64.5, yaw: -1.57 },
  ],
  'tuas': [
    // tuas-workshops
    { kind: 'cement', x: 93.7, y: 0, z: -60.96, yaw: 0 },
    { kind: 'gas', x: 29.07, y: 0, z: -67.5, yaw: -1.57 },
    { kind: 'drum', x: 17.06, y: 0, z: -67.5, yaw: 1.57 },
    { kind: 'cement', x: 28.86, y: 0, z: -52.1, yaw: -1.57 },
    { kind: 'drum', x: 17.06, y: 0, z: -52.1, yaw: 1.57 },
    { kind: 'gas', x: 75.19, y: 0, z: -57, yaw: 1.57 },
    // tuas-shipyard
    { kind: 'cement', x: 171.1, y: 0, z: 137.66, yaw: 3.14 },
    { kind: 'gas', x: 160.13, y: 0, z: 139.1, yaw: 1.57 },
    { kind: 'drum', x: 171.1, y: 0, z: 123.26, yaw: 0 },
    { kind: 'extinguisher', x: 164.8, y: 0, z: 187.9, yaw: 3.14 },
    { kind: 'cement', x: 163.66, y: 0, z: 120.9, yaw: -1.57 },
    { kind: 'drum', x: 167.6, y: 0, z: 187.63, yaw: 3.14 },
    { kind: 'gas', x: 159.2, y: 0, z: 187.76, yaw: 3.14 },
    { kind: 'gas', x: 158.78, y: 0, z: 187.76, yaw: 3.14 },
    // container-yard
    { kind: 'cement', x: -73.46, y: 0, z: 112.9, yaw: 1.57 },
    { kind: 'gas', x: -42.33, y: 0, z: 147.2, yaw: -1.57 },
    { kind: 'drum', x: -35.1, y: 0, z: 148.42, yaw: 0 },
    { kind: 'cement', x: -30.9, y: 0, z: 159.66, yaw: 3.14 },
    { kind: 'drum', x: -86.46, y: 0, z: 112.9, yaw: -1.57 },
    { kind: 'gas', x: -58.72, y: 0, z: 173.1, yaw: 1.57 },
    { kind: 'gas', x: -58.72, y: 0, z: 172.68, yaw: 1.57 },
  ],
  'pulau-ubin': [
    // ubin-quarry
    { kind: 'cement', x: -120.7, y: 0, z: -52, yaw: 3.14 },
    { kind: 'gas', x: -114.71, y: 0, z: -50.2, yaw: 1.57 },
    { kind: 'drum', x: -126.18, y: 0, z: -49.5, yaw: 1.57 },
    { kind: 'cement', x: -114.5, y: 0, z: -43.2, yaw: 1.57 },
    { kind: 'gas', x: -123.5, y: 0, z: -41.76, yaw: 3.14 },
    { kind: 'gas', x: -123.92, y: 0, z: -41.76, yaw: 3.14 },
    // ubin-village
    { kind: 'drum', x: 3.64, y: 2.44, z: 43, yaw: -1.57 },
    { kind: 'gas', x: -6.5, y: 0, z: 94.76, yaw: 0 },
    { kind: 'rice', x: 11.58, y: 0, z: 143.1, yaw: -1.57 },
    { kind: 'drum', x: -7.28, y: 0, z: 134, yaw: 1.57 },
    { kind: 'gas', x: -13.33, y: 0, z: 113.7, yaw: 1.57 },
    { kind: 'gas', x: -13.33, y: 0, z: 113.28, yaw: 1.57 },
    { kind: 'drum', x: 4.7, y: 0, z: 94.89, yaw: 0 },
    // ubin-kampong
    { kind: 'drum', x: 4.97, y: 4.27, z: 26.7, yaw: 1.57 },
    { kind: 'rice', x: -1.6, y: 2.46, z: 7.07, yaw: 0 },
    { kind: 'drum', x: 4, y: 1.82, z: 65.9, yaw: -1.57 },
    { kind: 'gas', x: 21.77, y: 3.6, z: 7.1, yaw: -1.57 },
    { kind: 'gas', x: 21.77, y: 3.6, z: 7.52, yaw: -1.57 },
    { kind: 'drum', x: 21.97, y: 2.97, z: 0.1, yaw: -1.57 },
  ],
};

/**
 * Drinks machines, two to most arenas, with their backs to a wall: x, y and z of the middle of the base, and the way the front faces.
 * None in the wild places. live-prop-sites.test.ts holds these to the same rules.
 */
export const DRINKS_MACHINES: Partial<Record<RegionId, readonly (readonly [number, number, number, number])[]>> = {
  'tuas': [
    [-23.05, 0, 157.17, 3.14], [-99.4, 0, 123.39, 3.14], // container-yard
    [68.88, 0, -37.35, 1.57], [37.12, 0, -36.6, -1.57], // tuas-workshops
    [203.5, 0, 99.35, -1.57], [203.5, 0, 128.5, -1.57], // tuas-shipyard
  ],
  'woodlands': [
    [-23.62, 0, -127, 1.57], [57.78, 0, -149.7, 1.57], // woodlands-park
    [-125.38, 0, 29.5, -1.57], [-99.02, 0, 3, 1.57], // woodlands-marsiling
    [11.5, 0, 91.38, 0], [29.62, 0, 38.25, -1.57], // woodlands-centre
  ],
  'bishan': [
    [-95.62, 0, -128, 1.57], [-24.38, 0, -128, -1.57], // bishan-court
    [71.4, 0, 116.92, 3.14], [34.12, 0, 56.6, -1.57], // bishan-junction
    [36.38, 0, 2, 1.57], [-104, 0, -64.12, 0], // bishan-river
  ],
  'toa-payoh': [
    [50, 0, -24.48, 3.14], // dragon-courtyard
    [-74.38, 0, -145.05, 0], // toa-payoh-central
    [164, 0, -134.82, 0], [192, 0, -134.82, 0], // toa-payoh-market
  ],
  'marina-bay': [
    [8.32, 0, 73.2, -1.57], [-21.68, 0, 78.3, -1.57], // marina-gardens
  ],
  'raffles-place': [
    [31, 0, 18.12, 3.14], // raffles-square
    [-167.66, 0, -75.16, -1.57], // raffles-boat-quay
    [200.88, 0, 35.62, 3.14], [126.88, 0, 19.89, 0], // raffles-change-alley
  ],
  'queenstown': [
    [-205.44, 0, 52.05, 0], [-168.75, 0, 49.72, 3.14], // queenstown-green
    [105.88, 0.8, -16.25, 1.57], // queenstown-town-centre
    [100.18, 0, 75.4, 1.57], [100.18, 0, 150.4, 1.57], // queenstown-strathmore
  ],
  'chinatown': [
    [-104.92, 0, -34, 1.57], [-135.08, 0, -32, -1.57], // chinatown-complex
  ],
  'kampong-glam': [
    [107.58, 0, 19, 1.57], [137.83, 0, 26.88, 0], // kampong-courts
    [-84.73, 0, -39.68, -1.57], [-83.27, 0, -10.33, 1.57], // kampong-istana
    [161.14, 0, -78, -1.57], [134.81, 0, -55.69, 1.57], // kampong-bazaar
    [-0.02, 0, -76, 1.57], [-23.5, 0, -41.82, 0], // kampong-mosque
  ],
  'jurong-lake': [
    [-114.7, 0, -6.37, 0], [-96.37, 0, 16.4, 1.57], // jurong-gardens
    [24.29, 0, 73.13, 0], [-1.43, 0, 53.62, 3.14], // jurong-science
    [163.48, 0, -72.6, 1.57], [122.38, 0, -103.75, 1.57], // jurong-gateway
  ],
  'changi': [
    [88.13, 0, 45, 1.57], [88.13, 0, 99, 1.57], // changi-arrival
    [-32.2, 0, -179.18, 3.14], [-65.62, 0, -147, 1.57], // changi-village
    [-92, 0, 51.62, 3.14], [-48, 0, 51.62, 3.14], // changi-jewel
  ],
  'upper-thomson': [
    [-14.38, 0, -39.5, -1.57], // thomson-crossing
    [-143.38, 0, 22.5, -1.57], // thomson-windsor
    [93, 0, -47.38, 3.14], [84, 0, 26.58, 0], // thomson-plaza
  ],
  'harbourfront': [
    [215.13, 0, 148.97, 1.57], [199.97, 0, 189.53, -1.57], // harbour-gateway
    [-94.75, 0, 111.38, 0], [-43.38, 0, 87.6, -1.57], // harbourfront-cruise
    [26.82, 0, 70, -1.57], [84.75, 0, 86.38, 3.14], // harbourfront-vivocity
  ],
  'sentosa': [
    [33.4, 0.3, 137.08, 0], [-33.5, 0.04, 132.67, 3.14], // sentosa-palms
    [-35, 13, -61.62, 0], // sentosa-imbiah
  ],
  'geylang': [
    [-70.24, 0, -76.38, 1.57], [-85.21, 0, -21.59, -1.57], // geylang-lorongs
    [175, 0, -33.32, 0], [219.42, 0, -16, -1.57], // geylang-serai
    [177, 0, 139.82, 3.14], // geylang-village
  ],
  'bukit-timah': [
    [-99, 0, 71.08, 0], [-69.5, 0, 76.67, 0], // timah-beauty-world
  ],
  'orchard': [
    [9.76, 0, 20.4, -1.57], [-36.25, 0, 11.25, 3.14], // orchard-boulevard
    [117.39, 0, -87.56, -1.57], [159.57, 0, -76.38, 3.14], // orchard-emerald
  ],
  'yishun': [
    [-15.12, 0, 46, 1.57], [-38, 0, 91.88, 0], // yishun-courts
    [-208, 0, -146.88, 3.14], [-162.62, 0, -164, 1.57], // yishun-chong-pang
    [2.97, 0, -90.5, -1.57], // yishun-interchange
    [-100, 0, -75.07, 0], [-40, 0, -75.07, 0], // yishun-northpoint
  ],
  'little-india': [
    [-68.32, 0, 85.4, 1.57], [-56.25, 0, 113, 1.57], // little-india-lanes
    [-192, 0, 78.38, 0], [-192, 0, 110.38, 0], // little-india-tekka
  ],
  'katong-joo-chiat': [
    [-14.5, 0, -26.83, 3.14], [-21.89, 0, -70.38, 1.57], // katong-court
    [-195.08, 0, 12.6, -1.57], [-177.8, 0, -20.68, 3.14], // katong-food-centre
    [-33.38, 0, 127.45, 3.14], [-132.12, 0, 140.67, 1.57], // katong-east-coast
  ],
  'tampines': [
    [-132.5, 0, -66.38, 3.14], [-132.5, 0, -13.62, 0], // tampines-market
    [107, 0, 104.88, 0], // tampines-square
  ],
  'punggol': [
    [78.38, 0, -185, 1.57], // punggol-point
    [-55.42, 0, 78.5, 1.57], // punggol-hawker
    [50.38, 0, -24.5, 1.57], [-11.6, 0, -8.68, 3.14], // punggol-waterway
  ],
  'pulau-ubin': [
    [-34.33, 0, 124.29, 0], [31.39, 0, 128.81, 1.57], // ubin-village
  ],
  'botanic-gardens': [
    [42.25, 0, 206.18, 0], [85.8, 0, 206.18, 0], // gardens-tanglin-gate
  ],
};

/**
 * Roller shutters: the middle of a doorway on its floor, which way its front faces, how wide and high it is, and half its
 * wall's thickness. All in doorways that were there already: the front and back of Smith Street's two shops, the side doors
 * of the halls at Tuas, and shopfronts in the village on Pulau Ubin.
 */
export const SHUTTERS: Partial<Record<RegionId, readonly (readonly [x: number, y: number, z: number, yaw: number, wide: number, tall: number, wall: number])[]>> = {
  chinatown: [[-30, 0, 64.3, 0, 4, 4.15, .2], [-28, 0, 49.7, 3.1416, 4, 4.15, .2], [6, 0, 64.3, 0, 4, 4.15, .2], [8, 0, 49.7, 3.1416, 4, 4.15, .2]],
  tuas: [[8.25, -70, -1], [8.25, -47, -1], [37.75, -70, 1], [37.75, -47, 1], [68.25, -73, -1], [68.25, -50, -1], [99.75, -73, 1], [99.75, -50, 1], [204.25, 112, -1], [204.25, 145, -1], [233.75, 112, 1], [233.75, 145, 1]].map(([x, z, side]) => [x, 0, z, side * Math.PI / 2, 5.2, 3.6, .25] as const),
  'pulau-ubin': [[-71.2, 0, 95.3, 3.1416, 4.2, 2.7, .12], [-2.95, 0, 94.4, 3.1416, 4.5, 2.7, .12], [60.8, 0, 91.2, 3.1416, 4.2, 2.7, .12], [-29.8, 0, 115.6, 0, 4.2, 2.7, .12]],
};

/** Durian stalls, one to an arena where durians are sold: Geylang, Chinatown, the markets. Laid out as the drinks machines are. */
export const DURIAN_STALLS: Partial<Record<RegionId, readonly (readonly [number, number, number, number])[]>> = {
  'geylang': [
    [-98.48, 0, -33.06, 3.14], // geylang-lorongs
    [177.08, 0, -16, -1.57], // geylang-serai
    [177.5, 0, 161.62, 0], // geylang-village
  ],
  'chinatown': [
    [-109.42, 0, -34, -1.57], // chinatown-complex
    [-28, 0, 68.98, 3.14], // smith-street
    [72.6, 0, 18.22, 0], // chinatown-temple
  ],
  'toa-payoh': [
    [164, 0, -167.52, 3.14], // toa-payoh-market
  ],
  'katong-joo-chiat': [
    [-185.3, 0, -21.02, 3.14], // katong-food-centre
    [-36.89, 0, 131.38, -1.57], // katong-east-coast
  ],
  'bukit-timah': [
    [-55.99, 0, 41.63, 1.57], // timah-beauty-world
  ],
  'kampong-glam': [
    [141.58, 0, -60, -1.57], // kampong-bazaar
  ],
  'little-india': [
    [-187.28, 0, 75, 1.57], // little-india-tekka
  ],
  'yishun': [
    [-201.5, 0, -167.72, 3.14], // yishun-chong-pang
  ],
  'tampines': [
    [-33, 0, -62.72, 3.14], // tampines-market
  ],
  'pulau-ubin': [
    [31.73, 0, 123.2, 1.57], // ubin-village
  ],
  'woodlands': [
    [-106.68, 0, 29.5, 1.57], // woodlands-marsiling
  ],
};
