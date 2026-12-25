declare module 'virtual:navigation-assets' {
  const assets: Record<string, string>;
  export default assets;
}
/** Each district's baked map, by district; empty where nothing is baked (baked-map.ts). */
declare module 'virtual:baked-maps' {
  const assets: Partial<Record<string, string>>;
  export default assets;
}
