export const BRAND = {
  name: "VEYRA",
  descriptor: "A Global Gemstone & Fine Jewellery House",
  philosophy: "Exceptional gemstones. Distinctive jewellery. Crafted around you.",
};

export const JEWELLERY_CATEGORIES = [
  { slug: "rings", name: "Rings" },
  { slug: "engagement-rings", name: "Engagement Rings" },
  { slug: "wedding-bands", name: "Wedding Bands" },
  { slug: "earrings", name: "Earrings" },
  { slug: "necklaces", name: "Necklaces" },
  { slug: "pendants", name: "Pendants" },
  { slug: "bracelets", name: "Bracelets" },
  { slug: "bangles", name: "Bangles" },
  { slug: "chains", name: "Chains" },
  { slug: "tennis-jewellery", name: "Tennis Jewellery" },
  { slug: "brooches", name: "Brooches" },
  { slug: "cufflinks", name: "Cufflinks" },
  { slug: "jewellery-sets", name: "Jewellery Sets" },
  { slug: "mens-jewellery", name: "Men's Jewellery" },
  { slug: "personalised-jewellery", name: "Personalised Jewellery" },
] as const;

export const GEMSTONES = [
  "emerald", "ruby", "sapphire", "tourmaline", "spinel", "tanzanite", "aquamarine", "morganite",
  "garnet", "amethyst", "citrine", "topaz", "peridot", "opal",
] as const;

export const LOOSE_GEM_COLLECTIONS = [
  { label: "All loose gemstones", href: "/gemstones/loose" },
  { label: "Matched pairs", href: "/gemstones/loose?grouping=MATCHED_PAIR" },
  { label: "Matched sets", href: "/gemstones/loose?grouping=MATCHED_SET" },
  { label: "Calibrated gemstones", href: "/gemstones/loose?calibrated=1" },
  { label: "Faceted stones", href: "/gemstones/loose?form=FACETED" },
  { label: "Cabochons", href: "/gemstones/loose?form=CABOCHON" },
  { label: "Rare gemstones", href: "/gemstones/other-varieties" },
];

export const DIAMOND_CATEGORIES = [
  { slug: "natural", name: "Natural Diamonds", origin: "NATURAL" as const },
  { slug: "laboratory-grown", name: "Laboratory-Grown Diamonds", origin: "LAB_GROWN" as const },
  { slug: "fancy-coloured", name: "Fancy-Coloured Diamonds", origin: undefined },
];

export const NAV = [
  { label: "New & Featured", href: "/new-featured" },
  {
    label: "Jewellery", href: "/jewellery",
    columns: [
      { title: "Categories", links: JEWELLERY_CATEGORIES.slice(0, 8).map((c) => ({ label: c.name, href: `/jewellery/${c.slug}` })) },
      { title: "More", links: JEWELLERY_CATEGORIES.slice(8).map((c) => ({ label: c.name, href: `/jewellery/${c.slug}` })) },
    ],
  },
  {
    label: "Gemstones", href: "/gemstones",
    columns: [
      { title: "By gemstone", links: GEMSTONES.slice(0, 8).map((g) => ({ label: g[0].toUpperCase() + g.slice(1), href: `/gemstones/${g}` })) },
      { title: "", links: [...GEMSTONES.slice(8).map((g) => ({ label: g[0].toUpperCase() + g.slice(1), href: `/gemstones/${g}` })), { label: "Other varieties", href: "/gemstones/other-varieties" }] },
      { title: "Loose stones", links: LOOSE_GEM_COLLECTIONS.map((l) => ({ label: l.label, href: l.href })) },
    ],
  },
  {
    label: "Diamonds", href: "/diamonds",
    columns: [{ title: "Diamonds", links: DIAMOND_CATEGORIES.map((d) => ({ label: d.name, href: `/diamonds/${d.slug}` })) }],
  },
  { label: "Engagement & Bridal", href: "/engagement-bridal" },
  { label: "High Jewellery", href: "/high-jewellery" },
  {
    label: "Bespoke", href: "/bespoke",
    columns: [
      { title: "The Atelier", links: [{ label: "Design in 3D", href: "/atelier" }, { label: "Begin a commission", href: "/bespoke" }, { label: "Gemstone sourcing", href: "/sourcing" }, { label: "Wedding planner", href: "/engagement-bridal/planner" }] },
      { title: "Gifting", links: [{ label: "Gift finder", href: "/gifts" }, { label: "Birthstones", href: "/gemstones/birthstones" }, { label: "Compare pieces", href: "/compare" }] },
    ],
  },
  {
    label: "Gemstone Universe", href: "/gemstones/universe",
    columns: [
      { title: "Discover", links: [{ label: "The Gemstone Universe", href: "/gemstones/universe" }, { label: "Science of Light", href: "/gemstones/light" }, { label: "Birthstone constellation", href: "/gemstones/birthstones" }, { label: "Discover with AI", href: "/discover" }] },
      { title: "Learn", links: [{ label: "VEYRA Academy", href: "/academy" }, { label: "Identify the Gemstone", href: "/academy/identify" }, { label: "Gemstone Explorer", href: "/gemstones/explorer" }, { label: "From Earth to Extraordinary", href: "/craftsmanship" }] },
      { title: "Exhibitions", links: [{ label: "High Jewellery Theatre", href: "/high-jewellery/theatre" }, { label: "Virtual exhibitions", href: "/exhibitions" }, { label: "House events", href: "/events" }] },
    ],
  },
  { label: "Journal", href: "/journal" },
];

export const FOOTER_LINKS = [
  { title: "The House", links: [["About VEYRA", "/about"], ["Our Craftsmanship", "/craftsmanship"], ["Our Standards", "/standards"], ["VEYRA Journal", "/journal"], ["Private Client", "/private-client"], ["VEYRA Trade", "/trade"]] },
  { title: "Services", links: [["VEYRA Concierge", "/concierge"], ["Book a Consultation", "/concierge/appointment"], ["Bespoke Atelier", "/bespoke"], ["Gemstone Sourcing", "/sourcing"], ["Gemstone Explorer", "/gemstones/explorer"], ["VEYRA Academy", "/academy"], ["The Atelier", "/atelier"]] },
  { title: "Client Care", links: [["Contact", "/contact"], ["FAQ", "/faq"], ["Shipping", "/policies/shipping"], ["Returns & Refunds", "/policies/returns-refunds"], ["Jewellery Care", "/policies/jewellery-care"]] },
  { title: "Legal", links: [["Privacy Policy", "/policies/privacy"], ["Terms & Conditions", "/policies/terms"], ["Product Disclosure", "/policies/product-disclosure"], ["Certification Policy", "/policies/certification-documentation"], ["Grievance", "/policies/grievance"]] },
] as const;

export const titleCase = (s: string) => s.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
