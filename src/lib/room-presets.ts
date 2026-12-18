export type WallQuad = {
  tl: { x: number; y: number }; // normalized 0..1
  tr: { x: number; y: number };
  br: { x: number; y: number };
  bl: { x: number; y: number };
};

export type ExcludeZone = {
  x: number;
  y: number;
  w: number;
  h: number;
  radius?: number;
  mode?: "solid" | "foreground_matte";
  threshold?: number;
};

export type RoomExamplePreset = {
  id: string;
  name: string;
  roomType: string;
  description: string;
  imageUrl: string;
  defaultWidthFt: number;
  defaultHeightFt: number;
  deductionSqFt: number;
  quad: WallQuad;
  excludeZones: ExcludeZone[];
  lightingMood: string;
};

export const ROOM_EXAMPLE_PRESETS: RoomExamplePreset[] = [
  {
    id: "living-room",
    name: "Modern Living Room",
    roomType: "Living Room",
    description: "Wide feature wall behind a contemporary sofa with soft side-window daylight.",
    imageUrl: "/images/rooms/living-room.jpg",
    defaultWidthFt: 14,
    defaultHeightFt: 10,
    deductionSqFt: 0,
    quad: {
      tl: { x: 0.148, y: 0.094 },
      tr: { x: 0.935, y: 0.094 },
      br: { x: 0.935, y: 0.708 },
      bl: { x: 0.148, y: 0.708 }
    },
    excludeZones: [
      // Sofa back cushions (tight architectural contour)
      { x: 0.331, y: 0.588, w: 0.341, h: 0.173, radius: 0.006 },
      // Sofa left & right armrests + base
      { x: 0.265, y: 0.64, w: 0.47, h: 0.145, radius: 0.005 },
      // Olive plant foliage & stem on right (color-keyed so wallpaper stays visible behind leaves)
      { x: 0.848, y: 0.428, w: 0.105, h: 0.245, mode: "foreground_matte", threshold: 20 },
      // Olive plant terracotta pot
      { x: 0.875, y: 0.665, w: 0.056, h: 0.095, radius: 0.01 }
    ],
    lightingMood: "Soft natural daylight"
  },
  {
    id: "bedroom",
    name: "Master Bedroom",
    roomType: "Bedroom",
    description: "Calm headboard accent wall framed by warm bedside lamps.",
    imageUrl: "/images/rooms/bedroom.jpg",
    defaultWidthFt: 12,
    defaultHeightFt: 10,
    deductionSqFt: 0,
    quad: {
      tl: { x: 0.15, y: 0.136 },
      tr: { x: 0.861, y: 0.136 },
      br: { x: 0.861, y: 0.718 },
      bl: { x: 0.15, y: 0.718 }
    },
    excludeZones: [
      // Upholstered king headboard
      { x: 0.348, y: 0.506, w: 0.304, h: 0.258, radius: 0.008 },
      // Left bedside lamp (matte keeps wall cleanly around shade & stem)
      { x: 0.248, y: 0.518, w: 0.078, h: 0.144, mode: "foreground_matte", threshold: 18 },
      // Left nightstand
      { x: 0.23, y: 0.658, w: 0.112, h: 0.115, radius: 0.008 },
      // Right bedside lamp
      { x: 0.674, y: 0.518, w: 0.078, h: 0.144, mode: "foreground_matte", threshold: 18 },
      // Right nightstand
      { x: 0.658, y: 0.658, w: 0.112, h: 0.115, radius: 0.008 }
    ],
    lightingMood: "Warm bedside ambient"
  },
  {
    id: "tv-wall",
    name: "TV Feature Lounge",
    roomType: "TV Wall",
    description: "Statement lounge wall above a sleek walnut media console.",
    imageUrl: "/images/rooms/tv-wall.jpg",
    defaultWidthFt: 11,
    defaultHeightFt: 9.5,
    deductionSqFt: 10,
    quad: {
      tl: { x: 0.088, y: 0.09 },
      tr: { x: 0.91, y: 0.09 },
      br: { x: 0.91, y: 0.775 },
      bl: { x: 0.088, y: 0.775 }
    },
    excludeZones: [
      // Walnut media console
      { x: 0.235, y: 0.686, w: 0.532, h: 0.14, radius: 0.006 },
      // Left vase + stems + books (foreground matte preserves stems)
      { x: 0.268, y: 0.532, w: 0.14, h: 0.158, mode: "foreground_matte", threshold: 20 },
      // Right ceramic vases
      { x: 0.652, y: 0.61, w: 0.068, h: 0.08, mode: "foreground_matte", threshold: 20 },
      // Olive tree foliage on right
      { x: 0.795, y: 0.422, w: 0.14, h: 0.295, mode: "foreground_matte", threshold: 20 },
      // Olive tree pot on right
      { x: 0.84, y: 0.708, w: 0.055, h: 0.105, radius: 0.01 },
      // Foreground sofa on left
      { x: 0.0, y: 0.642, w: 0.178, h: 0.22, radius: 0.01 }
    ],
    lightingMood: "Balanced architectural light"
  },
  {
    id: "office",
    name: "Office & Reception",
    roomType: "Office",
    description: "Clean modern workspace wall ideal for 3D architectural and marble textures.",
    imageUrl: "/images/rooms/office.jpg",
    defaultWidthFt: 13,
    defaultHeightFt: 10,
    deductionSqFt: 12,
    quad: {
      tl: { x: 0.005, y: 0.005 },
      tr: { x: 0.755, y: 0.005 },
      br: { x: 0.755, y: 0.74 },
      bl: { x: 0.005, y: 0.915 }
    },
    excludeZones: [
      // Wooden desk + chair
      { x: 0.286, y: 0.526, w: 0.412, h: 0.38, radius: 0.01 },
      // Fiddle-leaf fig plant
      { x: 0.655, y: 0.225, w: 0.165, h: 0.56, mode: "foreground_matte", threshold: 22 }
    ],
    lightingMood: "Bright crisp workspace light"
  }
];
