/** 3D map data. OpenFreeMap needs no key and may be used commercially; any MapLibre style address works. */
export const MAP_STYLE = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";
/** Heights of hills, from the public Terrain Tiles on AWS. "off" leaves the ground flat. */
export const TERRAIN = process.env.NEXT_PUBLIC_TERRAIN_URL === "off" ? "" : process.env.NEXT_PUBLIC_TERRAIN_URL || "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
