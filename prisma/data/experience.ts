/* VEYRA experience-platform seed content. Lessons are educational and factual; events are demonstration listings. */

export type Question = { q: string; options: string[]; answer: number; explain: string };

export const TIERS = [
  {
    code: "DISCOVER", name: "Discover", sortOrder: 0, tagline: "Every VEYRA account begins here.",
    benefits: ["The VEYRA Academy and Discovery Passport", "Saved designs, style boards and wishlist alerts", "Occasion reminders, if you choose", "Complimentary concierge by appointment"],
  },
  {
    code: "PRIVE", name: "Privé", sortOrder: 1, minSpend: 250000, minXp: 450,
    tagline: "For clients who have explored deeply or collected with us.",
    benefits: ["Everything in Discover", "Early access to selected new pieces", "Priority private consultations", "Invitations to collection previews and masterclasses", "Annual complimentary cleaning and inspection"],
  },
  {
    code: "MAISON", name: "Maison", sortOrder: 2, invitationOnly: true,
    tagline: "By invitation from the house.",
    benefits: ["Everything in Privé", "A named private-client advisor", "First sight of exceptional stones and one-of-one creations", "Private viewings, in person or by video", "Heirloom and collection management"],
  },
];

const L = (slug: string, title: string, gemstoneSlug: string | null, level: string, minutes: number, xp: number, summary: string, body: string, questions: Question[]) =>
  ({ slug, title, gemstoneSlug, level, minutes, xp, summary, body, questions });

export const LESSONS = [
  L("what-makes-a-gemstone", "What makes a gemstone", null, "FOUNDATION", 4, 20,
    "Beauty, durability and rarity — and why most gemstones are minerals.",
    `Most gemstones are **minerals**: naturally formed, inorganic solids with a defined chemical composition and an ordered crystal structure. A few are organic (pearl, amber, coral) and some are rocks (lapis lazuli).

A material is prized as a gemstone when it combines three qualities:

- **Beauty** — colour, brilliance, dispersion ("fire") or a special optical effect.
- **Durability** — resistance to scratching (hardness), breaking (toughness) and chemical or heat change (stability).
- **Rarity** — fine quality is uncommon.

The same mineral can produce different gems. Corundum gives ruby when coloured red by chromium, and sapphire in every other colour. Beryl gives emerald (green, from chromium and/or vanadium), aquamarine (blue) and morganite (pink).`,
    [
      { q: "Ruby and sapphire are both varieties of which mineral?", options: ["Beryl", "Corundum", "Spinel", "Quartz"], answer: 1, explain: "Both are corundum, aluminium oxide. Red corundum is ruby; other colours are sapphire." },
      { q: "Which of these is an organic gem?", options: ["Pearl", "Topaz", "Peridot", "Garnet"], answer: 0, explain: "Pearls are formed by molluscs, so they are organic." },
      { q: "Emerald, aquamarine and morganite are varieties of…", options: ["Tourmaline", "Beryl", "Corundum", "Topaz"], answer: 1, explain: "All three are beryl, coloured by different trace elements." },
    ]),
  L("hardness-and-toughness", "Hardness is not toughness", null, "FOUNDATION", 5, 20,
    "The Mohs scale, and why a hard stone can still chip.",
    `**Hardness** is resistance to scratching. The Mohs scale ranks minerals from 1 (talc) to 10 (diamond). It is relative, not linear: diamond is far more than "one step" harder than corundum (9).

**Toughness** is resistance to breaking and chipping. Diamond is extremely hard but has **cleavage** — planes along which it can split with a sharp blow. Jadeite and nephrite are not especially hard (around 6–7) but are exceptionally tough because of their interlocking fibrous or granular structure.

Everyday dust contains quartz (hardness 7), so stones below 7 — opal, for example, at around 5.5–6.5 — gradually lose polish when worn daily. That is why care guidance differs from stone to stone.`,
    [
      { q: "What does the Mohs scale measure?", options: ["Toughness", "Scratch resistance", "Density", "Brilliance"], answer: 1, explain: "Mohs ranks resistance to scratching." },
      { q: "Diamond can chip because it has…", options: ["Low hardness", "Cleavage", "High dispersion", "Low density"], answer: 1, explain: "Cleavage planes let diamond split under a sharp blow despite its hardness." },
      { q: "Why do stones softer than 7 lose polish with daily wear?", options: ["Sunlight", "Quartz in dust", "Skin oils", "Gold alloys"], answer: 1, explain: "Common dust contains quartz at hardness 7, which abrades softer stones." },
    ]),
  L("light-refraction-and-fire", "Light, refraction and fire", null, "INTERMEDIATE", 6, 25,
    "Refractive index, total internal reflection and dispersion — the physics of sparkle.",
    `When light enters a gemstone it slows and bends — **refraction**. The **refractive index (RI)** expresses how much: diamond ≈ 2.42, sapphire ≈ 1.76–1.77, quartz ≈ 1.54–1.55.

Light travelling inside a stone that meets a facet at more than the **critical angle** is reflected back inside rather than escaping — **total internal reflection**. The higher the RI, the smaller the critical angle (about 24.4° for diamond), so a well-cut diamond returns much of the light through its crown: brilliance.

Different wavelengths bend by slightly different amounts — **dispersion**. Diamond's dispersion (0.044) splits white light into flashes of spectral colour, called fire. Demantoid garnet (≈0.057) and sphene exceed it.

Proportions matter: a pavilion cut too deep or too shallow lets light leak out of the back.`,
    [
      { q: "Approximately what is diamond's refractive index?", options: ["1.54", "1.77", "2.42", "3.10"], answer: 2, explain: "Diamond's RI is about 2.42." },
      { q: "A higher RI gives a critical angle that is…", options: ["Larger", "Smaller", "Unchanged", "Exactly 45°"], answer: 1, explain: "Critical angle = arcsin(1/RI), so it shrinks as RI rises." },
      { q: "Spectral flashes of colour in a gem are caused by…", options: ["Pleochroism", "Dispersion", "Fluorescence", "Asterism"], answer: 1, explain: "Dispersion separates white light into its colours." },
    ]),
  L("emerald-essentials", "Emerald essentials", "emerald", "FOUNDATION", 5, 20,
    "Colour, inclusions and why oiling is normal disclosure, not a defect.",
    `Emerald is green beryl coloured by **chromium and/or vanadium**. Its value is driven chiefly by colour — a vivid, slightly bluish green of medium to medium-dark tone is most prized.

Most emeralds contain inclusions, often called the *jardin* (garden). Eye-visible inclusions are accepted far more readily in emerald than in diamond.

Fissures reaching the surface are very commonly filled with **oil or resin** to reduce their visibility. This is a long-standing, widely accepted practice — but it must be disclosed, and filled stones need gentle care: avoid ultrasonic and steam cleaners, heat and solvents.

Emerald is about 7.5–8 on the Mohs scale but, because of its inclusions, it has only fair to poor toughness.`,
    [
      { q: "Which elements colour emerald?", options: ["Iron and titanium", "Chromium and/or vanadium", "Copper", "Manganese"], answer: 1, explain: "Chromium and/or vanadium give emerald its green." },
      { q: "Which cleaning method should be avoided for most emeralds?", options: ["Soft brush and mild soapy water", "Ultrasonic cleaner", "Soft cloth", "Lukewarm water"], answer: 1, explain: "Ultrasonic vibration and heat can damage fillings and fissures." },
      { q: "Filling emerald fissures with oil is…", options: ["Never done", "Common but must be disclosed", "Illegal", "Only done to synthetics"], answer: 1, explain: "It is a common, accepted treatment that should always be disclosed." },
    ]),
  L("sapphire-beyond-blue", "Sapphire, beyond blue", "sapphire", "FOUNDATION", 5, 20,
    "Corundum in every colour except red, and how heat treatment is disclosed.",
    `Sapphire is gem **corundum** in any colour other than red. Blue sapphire owes its colour to **iron and titanium**. Pink, yellow, orange, green, purple and colour-change sapphires exist; the pinkish-orange variety is called *padparadscha*.

At 9 on the Mohs scale with good toughness, sapphire is excellent for everyday rings.

**Heating** to improve colour and clarity is the most common treatment and is widely accepted when disclosed. Other treatments — such as beryllium diffusion or lead-glass filling — are different in nature and value and require explicit disclosure. Only a gemmological laboratory report can confirm whether a stone is unheated.

Some sapphires show **asterism**, a six-rayed star, when cut en cabochon over aligned needle-like rutile inclusions.`,
    [
      { q: "What colours blue sapphire?", options: ["Chromium", "Iron and titanium", "Vanadium", "Copper"], answer: 1, explain: "Intervalence charge transfer between iron and titanium produces blue." },
      { q: "A pinkish-orange sapphire is called…", options: ["Padparadscha", "Pigeon's blood", "Paraíba", "Morganite"], answer: 0, explain: "Padparadscha describes the pink–orange colour range." },
      { q: "What confirms a sapphire is unheated?", options: ["Seller's word", "A gemmological laboratory report", "Its price", "Its colour"], answer: 1, explain: "Treatment detection requires laboratory testing." },
    ]),
  L("ruby-and-chromium", "Ruby and the glow of chromium", "ruby", "INTERMEDIATE", 5, 25,
    "Why some rubies seem to glow, and the role of fluorescence.",
    `Ruby is red corundum coloured by **chromium**. Chromium also causes **red fluorescence** under ultraviolet light — including the UV in daylight — which can make low-iron rubies appear to glow.

Iron dampens this fluorescence, which is one reason rubies from different geological environments can look different even at the same hue.

Ruby shares sapphire's hardness (9). Heat treatment is common. **Lead-glass filled** ("composite") ruby is a very different, much less durable product, and must always be disclosed as such.

Red spinel and garnet were historically mistaken for ruby; several famous "rubies" in historic regalia are spinels.`,
    [
      { q: "What causes ruby's red fluorescence?", options: ["Iron", "Chromium", "Titanium", "Lead"], answer: 1, explain: "Chromium is responsible for both colour and fluorescence." },
      { q: "Which element tends to suppress ruby's fluorescence?", options: ["Iron", "Chromium", "Aluminium", "Oxygen"], answer: 0, explain: "Iron quenches fluorescence." },
      { q: "Several historic 'rubies' in crown jewels are actually…", options: ["Garnet glass", "Spinel", "Tourmaline", "Topaz"], answer: 1, explain: "Red spinel was long mistaken for ruby." },
    ]),
  L("diamond-four-cs", "Diamonds and the four Cs", "diamond", "FOUNDATION", 6, 20,
    "Cut, colour, clarity and carat — and natural versus laboratory-grown.",
    `Diamond is crystallised carbon, the hardest natural material (Mohs 10).

- **Cut** describes proportions, symmetry and polish — how well the stone handles light. It is the C most influenced by human skill.
- **Colour** for white diamonds is graded from D (colourless) downward; fancy-coloured diamonds are graded differently.
- **Clarity** describes inclusions and blemishes under 10× magnification, from Flawless to Included.
- **Carat** is weight: 1 carat = 0.2 g.

**Laboratory-grown diamonds** (grown by HPHT or CVD) have essentially the same chemical, physical and optical properties as natural diamonds. They are real diamonds, but they are not natural, and they must always be clearly disclosed. VEYRA never mixes the two.`,
    [
      { q: "One carat equals…", options: ["0.1 g", "0.2 g", "1 g", "2 g"], answer: 1, explain: "A metric carat is 200 milligrams." },
      { q: "Which C is most dependent on the cutter's skill?", options: ["Carat", "Colour", "Clarity", "Cut"], answer: 3, explain: "Cut quality is determined by the cutter." },
      { q: "Laboratory-grown diamonds are…", options: ["Simulants like cubic zirconia", "Real diamond, but not natural", "Glass", "Identical in value"], answer: 1, explain: "They are diamond, grown in a laboratory, and must be disclosed as such." },
    ]),
  L("tourmaline-many-colours", "Tourmaline, many colours", "tourmaline", "INTERMEDIATE", 5, 25,
    "A complex borosilicate with the widest colour range of any gem family.",
    `Tourmaline is a complex boron silicate group. Its chemistry lets it form in nearly every colour, and single crystals are often **bicoloured** or zoned — "watermelon" tourmaline is pink at the core and green at the rim.

Tourmaline is strongly **pleochroic**: it can look noticeably different in colour or depth when viewed along different crystal directions. Cutters orient the stone to show its best colour.

Copper-bearing tourmaline with neon blue to green colours is known as *Paraíba-type*, after the Brazilian state where it was first found; the name describes the colour and chemistry, not necessarily the origin.

Hardness is 7–7.5, making it suitable for most jewellery with sensible care.`,
    [
      { q: "A pink core with a green rim is called…", options: ["Watermelon tourmaline", "Padparadscha", "Alexandrite", "Ametrine"], answer: 0, explain: "Watermelon tourmaline shows pink and green zoning." },
      { q: "Showing different colours along different crystal directions is…", options: ["Dispersion", "Pleochroism", "Asterism", "Adularescence"], answer: 1, explain: "Pleochroism is direction-dependent colour." },
      { q: "'Paraíba-type' tourmaline is coloured by…", options: ["Copper", "Chromium", "Iron only", "Lithium only"], answer: 0, explain: "Copper produces its neon blue-green." },
    ]),
];

export const CHALLENGES = [
  { slug: "identify-five", title: "Identify the Gemstone", description: "Correctly identify five gemstones from their properties.", kind: "IDENTIFY", target: 5, xp: 30 },
  { slug: "explore-the-universe", title: "Explore the Gemstone Universe", description: "Inspect eight different gemstones in the Gemstone Universe.", kind: "DISCOVER", target: 8, xp: 30 },
  { slug: "academy-foundations", title: "Academy foundations", description: "Complete three Academy lessons.", kind: "LESSONS", target: 3, xp: 40 },
];

export const ACHIEVEMENTS = [
  { code: "EMERALD_EXPLORER", name: "Emerald Explorer", description: "Completed the Emerald essentials lesson.", family: "SCHOLAR", xp: 30, rule: { type: "LESSONS_COMPLETED", gemstone: "emerald", count: 1 } },
  { code: "SAPPHIRE_SCHOLAR", name: "Sapphire Scholar", description: "Completed the sapphire lesson in the Academy.", family: "SCHOLAR", xp: 30, rule: { type: "LESSONS_COMPLETED", gemstone: "sapphire", count: 1 } },
  { code: "DIAMOND_ENTHUSIAST", name: "Diamond Enthusiast", description: "Completed the diamond lesson in the Academy.", family: "SCHOLAR", xp: 30, rule: { type: "LESSONS_COMPLETED", gemstone: "diamond", count: 1 } },
  { code: "GEMSTONE_COLLECTOR", name: "Gemstone Collector", description: "Discovered ten gemstones in the Gemstone Universe. (A digital collection — not ownership.)", family: "EXPLORER", xp: 50, rule: { type: "GEMS_DISCOVERED", count: 10 } },
  { code: "DESIGN_MIND", name: "The Design Mind", description: "Saved three designs in the Atelier.", family: "DESIGN", xp: 40, rule: { type: "DESIGNS_SAVED", count: 3 } },
  { code: "CONNOISSEUR", name: "The Connoisseur", description: "Completed every lesson in the Academy.", family: "CONNOISSEUR", xp: 100, rule: { type: "LESSONS_COMPLETED", count: 8 } },
  { code: "PRIVATE_CLIENT", name: "VEYRA Private Client", description: "Reached the Privé tier or above.", family: "CLIENT", xp: 0, rule: { type: "MEMBERSHIP_TIER", tier: "PRIVE" } },
];

export const EVENTS = [
  { slug: "colour-masterclass", title: "[DEMO] Masterclass: reading colour in gemstones", kind: "MASTERCLASS", summary: "An online session on hue, tone and saturation.", description: "A demonstration listing. In production this would be a live online masterclass led by a gemmologist. No session is scheduled in reality.", inDays: 21, location: "Online", capacity: 40, published: true },
  { slug: "prive-preview", title: "[DEMO] Privé collection preview", kind: "COLLECTION_PREVIEW", summary: "A preview of new pieces for Privé members.", description: "A demonstration listing that shows how tier-restricted events work. No preview is scheduled in reality.", inDays: 35, location: "Online", capacity: 20, minTier: "PRIVE", published: true },
  { slug: "maison-private-viewing", title: "[DEMO] Maison private viewing", kind: "PRIVATE_VIEWING", summary: "By invitation only.", description: "A demonstration listing for invitation-only viewings.", inDays: 50, location: "By appointment", capacity: 6, inviteOnly: true, minTier: "MAISON", published: true },
];
