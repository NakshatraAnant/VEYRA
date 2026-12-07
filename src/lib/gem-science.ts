/**
 * Typical optical and physical properties by gem species, as given in standard gemmological references.
 * These describe the species in general — individual stones vary, and nothing here is a measurement of a specific stone.
 */
export type GemScience = {
  slug: string; // matches GemstoneGuide.slug where one exists
  name: string;
  species: string;
  colour: string; // display / render colour (illustrative)
  family: "Beryl" | "Corundum" | "Diamond" | "Tourmaline" | "Spinel" | "Zoisite" | "Garnet" | "Quartz" | "Topaz" | "Olivine" | "Opal";
  ri: [number, number]; // refractive index range
  dispersion: number | null; // B–G interval; null where not meaningful
  mohs: string;
  crystal: string;
  lustre: string;
  commonTreatments: string;
  world: "UNIVERSE";
};

export const GEM_SCIENCE: GemScience[] = [
  { slug: "diamond", name: "Diamond", species: "Diamond", colour: "#e8edf2", family: "Diamond", ri: [2.417, 2.419], dispersion: 0.044, mohs: "10", crystal: "Cubic", lustre: "Adamantine", commonTreatments: "Natural diamonds may be clarity-enhanced (laser drilling, fracture filling) or colour-treated (HPHT, irradiation); laboratory-grown diamonds are a separate category.", world: "UNIVERSE" },
  { slug: "emerald", name: "Emerald", species: "Beryl", colour: "#1f8a5b", family: "Beryl", ri: [1.565, 1.602], dispersion: 0.014, mohs: "7.5–8", crystal: "Hexagonal", lustre: "Vitreous", commonTreatments: "Fissure filling with oils or resins is very common and should always be disclosed.", world: "UNIVERSE" },
  { slug: "ruby", name: "Ruby", species: "Corundum", colour: "#a3122f", family: "Corundum", ri: [1.762, 1.770], dispersion: 0.018, mohs: "9", crystal: "Trigonal", lustre: "Vitreous to sub-adamantine", commonTreatments: "Heat treatment is common; glass (lead-glass) filling occurs in lower grades and must be disclosed.", world: "UNIVERSE" },
  { slug: "sapphire", name: "Sapphire", species: "Corundum", colour: "#1d3f9a", family: "Corundum", ri: [1.762, 1.770], dispersion: 0.018, mohs: "9", crystal: "Trigonal", lustre: "Vitreous to sub-adamantine", commonTreatments: "Heat treatment is common; diffusion treatment exists and must be disclosed.", world: "UNIVERSE" },
  { slug: "tourmaline", name: "Tourmaline", species: "Tourmaline", colour: "#2e8f86", family: "Tourmaline", ri: [1.624, 1.644], dispersion: 0.017, mohs: "7–7.5", crystal: "Trigonal", lustre: "Vitreous", commonTreatments: "Heating and irradiation are used for some colours; fissure filling occurs.", world: "UNIVERSE" },
  { slug: "spinel", name: "Spinel", species: "Spinel", colour: "#c2335a", family: "Spinel", ri: [1.712, 1.762], dispersion: 0.020, mohs: "8", crystal: "Cubic", lustre: "Vitreous", commonTreatments: "Usually untreated; heat treatment is occasionally reported.", world: "UNIVERSE" },
  { slug: "tanzanite", name: "Tanzanite", species: "Zoisite", colour: "#4b3fa6", family: "Zoisite", ri: [1.691, 1.700], dispersion: 0.019, mohs: "6–7", crystal: "Orthorhombic", lustre: "Vitreous", commonTreatments: "Heat treatment to develop the blue-violet colour is routine.", world: "UNIVERSE" },
  { slug: "aquamarine", name: "Aquamarine", species: "Beryl", colour: "#6fb7cf", family: "Beryl", ri: [1.567, 1.590], dispersion: 0.014, mohs: "7.5–8", crystal: "Hexagonal", lustre: "Vitreous", commonTreatments: "Heat treatment to reduce green tones is common.", world: "UNIVERSE" },
  { slug: "morganite", name: "Morganite", species: "Beryl", colour: "#e3a6a0", family: "Beryl", ri: [1.572, 1.600], dispersion: 0.014, mohs: "7.5–8", crystal: "Hexagonal", lustre: "Vitreous", commonTreatments: "Heating and irradiation may be used to improve the pink colour.", world: "UNIVERSE" },
  { slug: "garnet", name: "Garnet", species: "Garnet group", colour: "#7b1e2b", family: "Garnet", ri: [1.714, 1.888], dispersion: 0.024, mohs: "6.5–7.5", crystal: "Cubic", lustre: "Vitreous to sub-adamantine", commonTreatments: "Generally untreated.", world: "UNIVERSE" },
  { slug: "amethyst", name: "Amethyst", species: "Quartz", colour: "#7a4fa3", family: "Quartz", ri: [1.544, 1.553], dispersion: 0.013, mohs: "7", crystal: "Trigonal", lustre: "Vitreous", commonTreatments: "Heat treatment may lighten colour; much citrine is heated amethyst.", world: "UNIVERSE" },
  { slug: "citrine", name: "Citrine", species: "Quartz", colour: "#e1a33b", family: "Quartz", ri: [1.544, 1.553], dispersion: 0.013, mohs: "7", crystal: "Trigonal", lustre: "Vitreous", commonTreatments: "Frequently produced by heating amethyst.", world: "UNIVERSE" },
  { slug: "topaz", name: "Topaz", species: "Topaz", colour: "#7fb4d8", family: "Topaz", ri: [1.609, 1.643], dispersion: 0.014, mohs: "8", crystal: "Orthorhombic", lustre: "Vitreous", commonTreatments: "Blue topaz is typically irradiated and heated; coatings exist and must be disclosed.", world: "UNIVERSE" },
  { slug: "peridot", name: "Peridot", species: "Olivine (forsterite)", colour: "#8db33a", family: "Olivine", ri: [1.654, 1.690], dispersion: 0.020, mohs: "6.5–7", crystal: "Orthorhombic", lustre: "Vitreous", commonTreatments: "Generally untreated.", world: "UNIVERSE" },
  { slug: "opal", name: "Opal", species: "Opal", colour: "#cfd8dc", family: "Opal", ri: [1.37, 1.47], dispersion: null, mohs: "5.5–6.5", crystal: "Amorphous", lustre: "Vitreous to resinous", commonTreatments: "Some opal is impregnated, smoke- or sugar-treated, or assembled as doublets/triplets — all must be disclosed.", world: "UNIVERSE" },
];

export const gemBySlug = (slug: string) => GEM_SCIENCE.find((g) => g.slug === slug);
export const meanRi = (g: GemScience) => (g.ri[0] + g.ri[1]) / 2;
/** Critical angle (degrees) for light inside the stone meeting air. */
export const criticalAngle = (ri: number) => (Math.asin(1 / ri) * 180) / Math.PI;
export const mohsMin = (m: string) => parseFloat(m);

/** Commonly used modern birthstone list (traditions vary by country; this is a convention, not a property of the stones). */
export const BIRTHSTONES: { month: number; name: string; gems: string[]; note?: string }[] = [
  { month: 1, name: "January", gems: ["garnet"] },
  { month: 2, name: "February", gems: ["amethyst"] },
  { month: 3, name: "March", gems: ["aquamarine"] },
  { month: 4, name: "April", gems: ["diamond"] },
  { month: 5, name: "May", gems: ["emerald"] },
  { month: 6, name: "June", gems: [], note: "Pearl, moonstone and alexandrite — not yet part of the VEYRA gemstone guides. Our concierge can source them." },
  { month: 7, name: "July", gems: ["ruby"] },
  { month: 8, name: "August", gems: ["peridot", "spinel"] },
  { month: 9, name: "September", gems: ["sapphire"] },
  { month: 10, name: "October", gems: ["opal", "tourmaline"] },
  { month: 11, name: "November", gems: ["topaz", "citrine"] },
  { month: 12, name: "December", gems: ["tanzanite"] },
];
