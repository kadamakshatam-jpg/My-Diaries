/** Hand-tuned antique-map geography for the Maharashtra sheet. */

export type LonLat = [number, number];

/** Main Sahyadri crest, north to south. */
export const sahyadriCrest: LonLat[] = [
  [73.38, 21.05],
  [73.47, 20.65],
  [73.53, 20.3],
  [73.62, 19.95],
  [73.66, 19.6],
  [73.72, 19.3],
  [73.76, 19.05],
  [73.75, 18.75],
  [73.72, 18.45],
  [73.8, 18.15],
  [73.88, 17.85],
  [73.9, 17.55],
  [73.95, 17.2],
  [74.0, 16.85],
  [73.95, 16.5],
  [73.9, 16.1],
  [73.83, 15.75],
];

/** Secondary ranges: Harishchandragad–Malshej, Ajanta–Satmala, Bhamragad. */
export const secondaryRidges: LonLat[][] = [
  [
    [73.62, 19.72],
    [73.85, 19.55],
    [74.15, 19.4],
    [74.4, 19.25],
  ],
  [
    [73.85, 20.55],
    [74.2, 20.4],
    [74.55, 20.3],
    [74.9, 20.25],
  ],
  [
    [74.7, 19.2],
    [75.1, 19.15],
    [75.5, 19.15],
  ],
  [
    [78.6, 20.6],
    [78.9, 20.25],
    [79.25, 19.95],
  ],
  [
    [76.9, 18.9],
    [77.2, 18.65],
    [77.45, 18.4],
  ],
];

export const rivers: { name: string; points: LonLat[]; width?: number }[] = [
  {
    name: "Godavari",
    points: [
      [73.53, 19.93],
      [73.8, 19.99],
      [74.2, 19.95],
      [74.48, 19.88],
      [74.9, 19.7],
      [75.38, 19.48],
      [75.9, 19.35],
      [76.4, 19.3],
      [76.77, 19.27],
      [77.31, 19.15],
      [77.9, 18.95],
      [78.5, 18.85],
      [79.2, 18.75],
      [79.9, 18.85],
    ],
    width: 2.2,
  },
  {
    name: "Bhima",
    points: [
      [73.55, 19.07],
      [73.85, 18.8],
      [74.05, 18.6],
      [74.58, 18.46],
      [75.0, 18.25],
      [75.43, 18.08],
      [75.9, 17.66],
      [76.2, 17.3],
    ],
    width: 1.7,
  },
  {
    name: "Krishna",
    points: [
      [73.65, 17.92],
      [73.9, 17.95],
      [74.18, 17.5],
      [74.35, 17.25],
      [74.58, 16.85],
      [74.85, 16.6],
      [75.2, 16.4],
    ],
    width: 2,
  },
  {
    name: "Tapi",
    points: [
      [76.4, 21.35],
      [76.0, 21.25],
      [75.7, 21.1],
      [75.2, 21.15],
      [74.7, 21.2],
      [74.1, 21.3],
      [73.5, 21.4],
      [72.95, 21.35],
    ],
    width: 1.8,
  },
  {
    name: "Wardha",
    points: [
      [78.0, 20.9],
      [78.3, 20.7],
      [78.6, 20.4],
      [78.8, 20.15],
      [79.0, 19.9],
    ],
    width: 1.3,
  },
  {
    name: "Wainganga",
    points: [
      [79.9, 21.4],
      [79.8, 21.0],
      [79.7, 20.6],
      [79.85, 20.2],
      [80.0, 19.8],
      [80.05, 19.4],
    ],
    width: 1.4,
  },
  {
    name: "Pravara",
    points: [
      [73.62, 19.55],
      [73.85, 19.62],
      [74.1, 19.7],
      [74.5, 19.72],
    ],
    width: 0.9,
  },
  {
    name: "Purna",
    points: [
      [76.4, 20.9],
      [76.7, 20.5],
      [76.85, 20.1],
      [77.0, 19.75],
      [77.15, 19.4],
    ],
    width: 0.9,
  },
];

export const seaRoutes: LonLat[][] = [
  [
    [72.75, 19.0],
    [72.65, 18.6],
    [72.7, 18.1],
    [72.75, 17.6],
  ],
  [
    [72.72, 16.6],
    [72.8, 16.2],
    [73.0, 15.9],
  ],
];

export type MapLabel = {
  text: string;
  lng: number;
  lat: number;
  size?: number;
  rotate?: number;
  kind?: "region" | "district" | "sea" | "city";
};

export const mapLabels: MapLabel[] = [
  { text: "NORTH KONKAN", lng: 73.1, lat: 19.6, size: 11, rotate: -78, kind: "region" },
  { text: "SOUTH KONKAN", lng: 73.35, lat: 17.4, size: 11, rotate: -76, kind: "region" },
  { text: "SAHYADRI", lng: 73.95, lat: 18.9, size: 13, rotate: -79, kind: "region" },
  { text: "MAHARASHTRA", lng: 76.35, lat: 20.35, size: 26, kind: "region" },
  { text: "MARATHWADA", lng: 76.5, lat: 19.0, size: 14, kind: "region" },
  { text: "VIDARBHA", lng: 78.95, lat: 20.55, size: 15, kind: "region" },
  { text: "KHANDESH", lng: 75.2, lat: 21.25, size: 13, kind: "region" },
  { text: "THE DESH", lng: 75.2, lat: 18.2, size: 12, kind: "region" },
  { text: "ARABIAN SEA", lng: 72.72, lat: 17.1, size: 16, rotate: -80, kind: "sea" },
  { text: "Mumbai", lng: 72.88, lat: 19.08, size: 9, kind: "city" },
  { text: "Pune", lng: 73.86, lat: 18.52, size: 9, kind: "city" },
  { text: "Nashik", lng: 73.79, lat: 20.0, size: 9, kind: "city" },
  { text: "Nagpur", lng: 79.09, lat: 21.15, size: 9, kind: "city" },
  { text: "Kolhapur", lng: 74.24, lat: 16.7, size: 9, kind: "city" },
  { text: "Chh. Sambhajinagar", lng: 75.34, lat: 19.88, size: 8, kind: "city" },
  { text: "Solapur", lng: 75.91, lat: 17.66, size: 8, kind: "city" },
  { text: "Nanded", lng: 77.31, lat: 19.15, size: 8, kind: "city" },
  { text: "Ratnagiri", lng: 73.31, lat: 17.0, size: 8, kind: "city" },
  { text: "Amravati", lng: 77.75, lat: 20.93, size: 8, kind: "city" },
];

export const scaleBar = { lng: 76.2, lat: 15.62, km: 100 };
