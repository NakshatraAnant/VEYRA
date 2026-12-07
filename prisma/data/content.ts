// Editorial, policy and FAQ starter content. Policy texts are TEMPLATES requiring professional legal review.

export const JOURNAL_CATEGORIES = [
  ["gemstone-education", "Gemstone Education"], ["diamond-education", "Diamond Education"], ["buying-guides", "Jewellery Buying Guides"],
  ["craftsmanship", "Craftsmanship"], ["design-styling", "Design and Styling"], ["bridal", "Bridal"], ["jewellery-care", "Jewellery Care"],
  ["sourcing-stories", "Sourcing Stories"], ["brand-stories", "Brand Stories"],
] as const;

export const ARTICLES = [
  {
    slug: "natural-and-laboratory-grown-diamonds", title: "Natural and Laboratory-Grown Diamonds: A Clear Comparison", category: "diamond-education", art: { composition: "loose", gem: "diamond", shape: "round" }, tags: ["diamonds", "disclosure"], read: 6,
    excerpt: "Both are diamonds. Here is how they differ in origin, documentation and value — and why we never blur the line.",
    body: `## Two origins, one material\n\nA laboratory-grown diamond has essentially the same chemical composition and crystal structure as a natural diamond. The difference is **origin**: natural diamonds formed deep in the earth over geological time, while laboratory-grown diamonds are created in a controlled environment using processes such as CVD (chemical vapour deposition) or HPHT (high pressure, high temperature).\n\n## How to tell them apart\n\nThey cannot reliably be separated by eye. Gemmological laboratories use specialised instruments to identify origin. This is why documentation matters.\n\n## Our disclosure practice\n\n- Every VEYRA listing states whether a diamond is **natural** or **laboratory-grown**.\n- Laboratory-grown diamonds are never described with terms that suggest natural origin.\n- Where an independent grading report exists, we show the issuing laboratory and report number so you can verify it directly with the laboratory.\n\n## Value considerations\n\nLaboratory-grown diamonds are typically priced well below natural diamonds of similar appearance, and their resale market differs. Choose the origin that fits your values and expectations — our concierge can walk you through both.`,
  },
  {
    slug: "understanding-gemstone-treatments", title: "Understanding Gemstone Treatments", category: "gemstone-education", art: { composition: "loose", gem: "sapphire", shape: "cushion", backdrop: "ivory" }, tags: ["treatments", "disclosure", "sapphire", "emerald"], read: 7,
    excerpt: "Heating, oiling, filling, irradiation — what common treatments mean, and what to ask before you buy.",
    body: `## Why treatments exist\n\nMany gemstones are treated to improve colour or clarity. Some treatments are long-established and stable; others significantly affect durability and value. What matters most is **disclosure**.\n\n## Common treatments\n\n| Treatment | Commonly seen in | What to know |\n|---|---|---|\n| Heating | Sapphire, ruby, tanzanite, aquamarine | Widespread and generally stable |\n| Oil / resin filling | Emerald | Extent should be stated; avoid ultrasonic cleaning |\n| Irradiation | Blue topaz | Typical for blue topaz; stable when properly processed |\n| Glass filling | Ruby (lower grades) | Materially affects durability and value |\n\n## How VEYRA describes treatment\n\nEach product shows the disclosed treatment **and the basis for it** — for example, \"independent laboratory report\" or \"seller disclosure\". A seller disclosure is not the same as laboratory testing, and we say so.`,
  },
  {
    slug: "choosing-an-engagement-ring", title: "Choosing an Engagement Ring: A Calm, Practical Guide", category: "buying-guides", art: { composition: "solitaire", gem: "diamond", shape: "oval", metal: "white" }, tags: ["engagement", "bridal", "diamonds"], read: 8,
    excerpt: "Shape, setting, metal and stone — a step-by-step approach to a ring that will be worn for a lifetime.",
    body: `## Start with the wearer\n\nConsider daily routine and style. A bezel setting protects the stone for active hands; a raised claw setting maximises light.\n\n## Choose a shape\n\nRound brilliants maximise sparkle. Ovals and pears elongate the finger. Emerald cuts show clarity and a quieter, mirror-like light.\n\n## Choose a metal\n\nPlatinum is dense and naturally white. 18K gold offers yellow, white and rose tones. White gold is often rhodium-plated and may need re-plating over time.\n\n## Natural or laboratory-grown?\n\nBoth are diamonds; the difference is origin and value. Our configurator makes the choice explicit and shows the price of each.\n\n## Sizing\n\nIf unsure, choose your best estimate — VEYRA Concierge can advise on resizing for eligible designs.`,
  },
  {
    slug: "caring-for-fine-jewellery", title: "Caring for Fine Jewellery at Home", category: "jewellery-care", art: { composition: "band", gem: "diamond", metal: "yellow", backdrop: "ivory" }, tags: ["care"], read: 4,
    excerpt: "Simple habits that keep gemstones bright and settings secure.",
    body: `## Everyday habits\n\n- Put jewellery on last, after cosmetics and fragrance.\n- Remove rings for gym sessions, gardening and cleaning.\n- Store pieces separately to prevent scratching.\n\n## Cleaning\n\nMost diamonds, sapphires and rubies can be cleaned with lukewarm water, mild soap and a soft brush. **Do not** use ultrasonic or steam cleaners on emeralds, opals, tanzanite or any filled or fragile stone.\n\n## Check settings\n\nHave claws and settings inspected periodically by a qualified jeweller, especially on rings worn every day.`,
  },
  {
    slug: "the-art-of-matching-gemstones", title: "The Art of Matching Gemstones", category: "sourcing-stories", art: { composition: "pair", gem: "aquamarine", shape: "emerald" }, tags: ["matched pairs", "sourcing"], read: 5,
    excerpt: "Why matched pairs and suites take time to assemble — and what 'matched' really means.",
    body: `## What makes a match\n\nA matched pair or set agrees in colour, tone, saturation, size, cut and proportions so that the stones read as one when worn.\n\n## Why it takes time\n\nGemstones vary naturally. Finding two or more stones that agree closely can require reviewing many candidates.\n\n## Ordering matched stones with VEYRA\n\nUse our gemstone sourcing service to describe what you need. We will propose options, explain any compromises, and confirm timelines before anything is procured.`,
  },
  {
    slug: "from-sketch-to-setting", title: "From Sketch to Setting: How a Bespoke Piece Comes Together", category: "craftsmanship", art: { composition: "brooch", gem: "tanzanite", metal: "white", backdrop: "champagne" }, tags: ["bespoke", "process"], read: 6,
    excerpt: "The stages of a bespoke commission, and the approvals you control at each step.",
    body: `## 1. Consultation\n\nWe begin with your brief — occasion, style, budget and timeline.\n\n## 2. Design proposal\n\nSketches or renders are prepared for your review. Nothing proceeds without your feedback.\n\n## 3. Quotation and approval\n\nYou receive a written quotation. **Manufacturing begins only after your approval is recorded.**\n\n## 4. Making and quality inspection\n\nThe piece is crafted and then inspected against the agreed specification before dispatch.\n\n## 5. Delivery\n\nInsured delivery, with documentation for your records.`,
  },
  {
    slug: "a-guide-to-birthstones", title: "A Guide to Birthstones", category: "gemstone-education", art: { composition: "parcel", gem: "amethyst", shape: "round", backdrop: "ivory" }, tags: ["birthstones", "gifting"], read: 5,
    excerpt: "Month-by-month birthstones and how to choose one for everyday wear.",
    body: `## Birthstones by month\n\nJanuary — garnet · February — amethyst · March — aquamarine · April — diamond · May — emerald · June — pearl, moonstone or alexandrite · July — ruby · August — peridot or spinel · September — sapphire · October — opal or tourmaline · November — topaz or citrine · December — tanzanite, zircon or turquoise.\n\n## Choosing for wear\n\nHarder stones such as sapphire and ruby suit rings worn daily. Softer stones like opal are lovely in pendants and earrings.\n\nExplore our Personalised Birthstone Ring to choose a stone and metal.`,
  },
  {
    slug: "styling-coloured-gemstones", title: "Styling Coloured Gemstones", category: "design-styling", art: { composition: "earrings", gem: "ruby", shape: "pear", metal: "rose", backdrop: "emerald" }, tags: ["styling"], read: 4,
    excerpt: "Pairing gemstones with metals, skin tones and occasions — practical, not prescriptive.",
    body: `## Metal and stone\n\nYellow gold warms emeralds and rubies; white metals sharpen blues and violets; rose gold flatters morganite and pink tourmaline.\n\n## Layering colour\n\nPair a single coloured stone with diamonds for balance, or combine tones from the same family for a tonal look.\n\n## Day to evening\n\nA coloured-stone pendant on a fine chain moves easily from day to evening; add drop earrings for occasions.`,
  },
];

export const POLICIES = [
  ["privacy", "Privacy Policy"], ["terms", "Terms and Conditions"], ["shipping", "Shipping Policy"], ["returns-refunds", "Return and Refund Policy"],
  ["cancellation", "Cancellation Policy"], ["warranty", "Warranty Policy"], ["jewellery-care", "Jewellery Care"], ["product-disclosure", "Product Disclosure Policy"],
  ["certification-documentation", "Certification and Documentation Policy"], ["international-shipping", "International Shipping Information"], ["grievance", "Contact and Grievance Information"],
] as const;

const NOTICE = "> **Template — requires professional legal review.** This text is a starting point prepared for VEYRA and has not been approved by a legal professional. Business-specific details marked [in brackets] must be completed before launch.\n\n";

export const POLICY_BODIES: Record<string, string> = {
  privacy: NOTICE + `## Information we collect\n\nWe collect information you provide (name, contact details, addresses, enquiry details), order information, and limited technical data required to operate the website securely.\n\n## How we use it\n\nTo fulfil orders and enquiries, provide customer service, meet legal obligations, and — only with your consent — send marketing communications or enable analytics.\n\n## Sharing\n\nWe share data only with service providers needed to operate (payments, shipping, email), under appropriate agreements, or where required by law.\n\n## Your choices\n\nYou may access, correct or request deletion of your data by contacting [privacy contact]. Analytics and marketing are opt-in.\n\n## Data retention\n\n[Retention periods to be defined with legal counsel, including tax record requirements.]`,
  terms: NOTICE + `## About these terms\n\nThese terms govern use of the VEYRA website operated by [legal entity name, registered address, CIN/GSTIN].\n\n## Products and descriptions\n\nWe aim to describe products accurately. Gemstones are natural or laboratory-grown materials and each is unique. Specifications are stated with their basis (laboratory report, internal inspection or seller disclosure).\n\n## Pricing\n\nPrices are in INR and include applicable GST unless stated. We reserve the right to correct pricing errors before an order is confirmed.\n\n## Orders\n\nAn order is confirmed only when payment is verified by our payment provider.\n\n## Governing law\n\n[Jurisdiction to be confirmed by legal counsel.]`,
  shipping: NOTICE + `## Domestic shipping (India)\n\nAll shipments are insured and require signature on delivery. Ready-stock pieces typically dispatch within the timeframe shown on each product. Made-to-order and bespoke timelines are confirmed individually.\n\n## Charges\n\nComplimentary insured shipping on orders above ₹25,000; otherwise a standard charge applies at checkout. Express insured delivery is available at an additional charge.\n\n## Carriers\n\n[Shipping partners to be confirmed.]`,
  "returns-refunds": NOTICE + `## Eligibility\n\nEligible ready-stock pieces may be returned within the window shown on the product page (typically 15 days from delivery) in original, unworn condition with all documentation.\n\n## Exclusions\n\nBespoke, personalised, resized and made-to-order pieces, and loose gemstones sourced on request, may not be eligible unless faulty. Product-specific rules are shown on each product.\n\n## Process\n\nSubmit a return request from your account. Returned items are inspected on receipt. Approved refunds are issued to the original payment method through our payment provider.`,
  cancellation: NOTICE + `Orders for ready-stock pieces may be cancelled before dispatch. Made-to-order and bespoke commissions may be cancelled before manufacturing approval; after approval, cancellation terms in your quotation apply.`,
  warranty: NOTICE + `VEYRA jewellery is covered against manufacturing defects for [period] from delivery. The warranty does not cover normal wear, accidental damage, loss of stones due to impact, or work by third parties.`,
  "jewellery-care": `## Everyday care\n\nRemove jewellery for sport, cleaning and swimming. Store pieces separately in soft pouches.\n\n## Cleaning\n\nUse lukewarm water, mild soap and a soft brush for durable stones such as diamond, sapphire and ruby. Avoid ultrasonic and steam cleaning for emerald, opal, tanzanite and treated or filled stones.\n\n## Servicing\n\nHave settings checked periodically. Contact VEYRA Concierge to arrange inspection or cleaning.`,
  "product-disclosure": NOTICE + `## Our disclosure principles\n\n- **Natural vs laboratory-grown:** always stated explicitly.\n- **Treated vs untreated:** the known or disclosed treatment is stated, together with its basis.\n- **Seller description vs independent report:** we distinguish what a supplier has told us from what an independent laboratory has reported.\n- **Estimated vs verified origin:** geographic origin is shown only with its basis (laboratory opinion or seller estimate) and is never presented as certain.\n- **Internal inspection vs independent certification:** VEYRA Verified checks are internal and are not a substitute for independent laboratory certification.`,
  "certification-documentation": NOTICE + `## Independent reports\n\nWhere a product has an independent laboratory report, we display the laboratory name and report number. You should verify the report directly with the issuing laboratory.\n\n## Internal documentation\n\nVEYRA may provide internal specification sheets. These are not independent certifications.\n\n## VEYRA Passport\n\nA digital product record listing specifications, documents and service history for eligible pieces. It does not constitute independent authentication.`,
  "international-shipping": NOTICE + `International delivery is **not yet available** for online checkout. Clients outside India may contact VEYRA Concierge; any international order would be quoted individually including duties, taxes and export documentation, subject to destination regulations.`,
  grievance: NOTICE + `## Contact\n\nEmail: [concierge email] · Phone: [phone] · Address: [registered address]\n\n## Grievance Officer\n\nName: [to be appointed] · Email: [grievance email]\n\nWe acknowledge complaints within [48 hours] and aim to resolve them within [timeframe required by applicable rules].`,
};

export const FAQS = [
  ["Orders & Payment", "How do I know my order is confirmed?", "An order is confirmed only once our payment provider verifies your payment. You will see the status in your account and receive an email."],
  ["Orders & Payment", "Which payment methods do you accept?", "Online payments will be processed via Razorpay (UPI, cards, netbanking) once our merchant account is activated. In the current local demonstration, payments are simulated and no money moves."],
  ["Orders & Payment", "Are prices inclusive of GST?", "Yes. Prices shown in INR include applicable GST; the tax component is shown at checkout."],
  ["Products", "Do you sell laboratory-grown diamonds?", "Yes, and they are always clearly labelled as laboratory-grown. Natural and laboratory-grown diamonds are never mixed or described ambiguously."],
  ["Products", "Are your gemstones treated?", "Some are. Each product shows the disclosed treatment and the basis for that disclosure — an independent laboratory report or a seller disclosure."],
  ["Products", "What does 'VEYRA Verified' mean?", "It summarises internal checks we have recorded for a product (inspection, documentation, disclosure review). It is not independent laboratory certification."],
  ["Bespoke", "How long does a bespoke piece take?", "Timelines depend on design and stone availability and are confirmed in your quotation. Manufacturing begins only after you approve the design and quotation."],
  ["Bespoke", "Can you source a specific gemstone?", "Yes. Use the Gemstone Sourcing form to describe your requirements; we will propose options before anything is procured."],
  ["Shipping & Returns", "Do you ship internationally?", "Not yet via online checkout. Please contact VEYRA Concierge to discuss international requests."],
  ["Shipping & Returns", "Can I return a piece?", "Eligible ready-stock pieces can be returned within the window shown on the product page. Bespoke and personalised items are generally not returnable unless faulty."],
  ["Account", "Do I need an account to order?", "No — guest checkout is available. An account lets you track orders, save a wishlist and manage enquiries."],
  ["Trade", "Do you work with jewellers and designers?", "Yes. Apply for a VEYRA Trade account for sourcing, matched pairs, manufacturing and wholesale enquiries."],
];

export const COLLECTIONS = [
  ["lumiere", "Lumière", "Light-led designs centred on brilliance and clean lines."],
  ["aurora-botanica", "Aurora Botanica", "Botanical forms rendered in coloured gemstones."],
  ["maison-noir", "Maison Noir", "Deep, saturated stones with a contemporary, architectural edge."],
  ["riviera", "Riviera", "Lines of light: rivière necklaces and tennis jewellery."],
  ["heritage-atelier", "Heritage Atelier", "Archival inspiration, contemporary proportion."],
] as const;
