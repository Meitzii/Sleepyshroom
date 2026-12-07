export const DEFAULT_DIGITAL_SHOP_TERMS = {
  title: 'Digital Shop Terms & Conditions',
  lastUpdated: 'December 2026',
  content: `## A. Digital Products
All items available in the Cheumeitzii Digital Shop are downloadable digital creations crafted for personal enjoyment, including:
- Desktop Wallpapers, Mobile Wallpapers, and Tablet Wallpapers.
- Digital Illustrations and downloadable artwork prints.
- Printable Art, seasonal collections, digital bundles, and freebies.
- Digital Stationery kits, journals, planners, trackers, and stickers.

## B. Payment & Purchases
We accept verified USD payments through PayPal and major Debit or Credit Cards, as well as Philippine Peso (PHP) QR payments via GCash and Maya where enabled. Every order is processed in real time, and purchases are only confirmed once payment is verified or successfully completed at checkout. Freebies ($0.00) and 100% promo orders confirm upon submission.

## C. Digital Downloads
All products are 100% digital—no physical merchandise or printed goods will be shipped. Immediately after your payment succeeds, you will receive instant high-resolution download access on your Order Confirmation screen, inside your Customer Account order history, and via your confirmation email link. If a download link expires, fails to load, or a ZIP archive fails to unpack, email us at shop.sleepyshroom@gmail.com with your order number and we will promptly issue fresh download access.

## D. Personal Usage Rights
Every digital product purchased or downloaded from the shop is licensed strictly for personal, non-commercial use on your own personal devices or for your own personal non-commercial printing (where labeled Printable Art). You may NOT resell, redistribute, upload publicly, share file links, repackage, trace, or claim any Cheumeitzii artwork as your own. Strictly NO use of any files in artificial intelligence (AI) training, machine-learning datasets, generative prompts, NFTs, or blockchain minting without explicit written permission.

## E. Copyright & Ownership
Cheumeitzii (Mei) retains 100% copyright, moral rights, and intellectual property ownership over every original illustration, character, wallpaper, and digital design sold or gifted in this shop. Purchasing a digital product grants a personal-use download license only—it never transfers copyright ownership or grants commercial reproduction rights unless explicitly stated in writing.

## F. Refunds & Exchanges
Because digital files cannot be physically returned once delivered and accessed, digital shop purchases are generally final. However, we stand behind our files with fair support and full compliance with applicable consumer protection laws:
- Duplicate purchases of the exact same digital product reported within 14 days will be refunded upon order verification.
- Corrupted, missing, or inaccessible files will be replaced or reissued promptly, and if a verified technical defect on our end cannot be resolved, a refund will be provided.

## G. Customer Support
If you experience any issue with payment verification, download links, file compatibility, or product details, please reach out via our Contact page or email shop.sleepyshroom@gmail.com. Please include your order number and email address so we can assist you quickly (typically within 24–48 hours).`,
};

export const DEFAULT_COMMISSION_TERMS = {
  title: 'Commission Terms of Service',
  lastUpdated: 'December 2026',
  ownerReviewRequiredNotice:
    'If you have existing Commission Terms hosted on Carrd, Ko-fi, or Google Docs, you can paste or edit them anytime in Admin Dashboard -> Settings -> Commission Terms of Service. Digital Shop purchases remain governed separately by Digital Shop Terms & Conditions.',
  content: `## 1. Commission Scope & Communication
These Commission Terms of Service apply exclusively to custom artwork requests (Chibi Icon YCH, Custom Chibi Icon, Custom Icon Illustration, and Glossy Roblox GFX) ordered through Cheumeitzii. Submitting a commission request reserves a review spot and is separate from Digital Shop purchases.

## 2. Clear References & Revisions
Please provide clear visual references, color notes, pose details, and any add-on preferences when submitting your form. Minor adjustments are welcome during the sketch stage; major pose or outfit redesigns after lineart/coloring has begun may incur an additional revision fee.

## 3. Turnaround & Queue Progress
Estimated turnaround times (typically 3–14 days depending on commission tier) begin once your slot is accepted and invoice payment is arranged. You can track real-time commission status anytime on the public Commission Queue page.

## 4. Usage Rights (Personal vs. Commercial)
Standard commissions are licensed for personal display (social avatars, headers, personal profiles with visible credit to Cheumeitzii). Merchandise resale, monetization, branding logos, or commercial streaming packages require the Commercial Rights add-on or prior written agreement. Strictly NO AI dataset training or NFT/blockchain minting is permitted.

## 5. Payments & Refunds for Commissions
Commission invoices and payment instructions are confirmed directly after slot acceptance. Refunds are only available if work on the sketch has not yet started or if the artist must cancel due to unforeseen circumstances.`,
};

export const DEFAULT_COMMISSION_SETTINGS = {
  availabilityStatus: 'open', // 'open' | 'waitlist' | 'closed'
  openSlots: 4,
  maxSlots: 6,
  turnaroundNotice: 'Estimated turnaround is 3–14 days depending on tier & queue position.',
  orderInstructions: [
    'Review the 4 commission categories, base prices, and optional add-ons below.',
    'Check the live Commission Queue & availability status before submitting your brief.',
    'Submit your character details and reference image links in the independent Commission Request form.',
    'Once accepted, Cheumeitzii confirms your queue ticket, final total, and sketch updates via email or your chosen social handle.',
  ],
  commissionContactNote:
    'Questions before commissioning? Email shop.sleepyshroom@gmail.com or message @meitzii.art on Instagram.',
};

export const DEFAULT_COMMISSION_PACKAGES = [
  {
    id: 'comm-chibi-ych',
    slug: 'chibi-icon-ych',
    title: 'Chibi Icon YCH',
    subtitle: 'Adorable Fixed-Pose Pastel Chibi Avatar',
    description:
      'A super cute square chibi avatar drawn into one of Cheumeitzii’s signature cozy YCH poses—hugging a glowing crescent star, plush mushroom, or warm teacup with pastel shading.',
    basePrice: 12.0,
    turnaroundDays: '3–5 days',
    sampleImages: ['/src/assets/images/commission_chibi_ych_1796613191819.jpg'],
    includedItems: [
      '2048 x 2048 px high-res PNG avatar',
      'Choice of cozy pastel backdrop or transparent PNG',
      '1 complimentary sketch check & expression tweak',
    ],
    addons: [
      { id: 'addon-prop', label: 'Custom Plushie / Teacup Prop', price: 3.0 },
      { id: 'addon-detailed', label: 'Detailed Frilly Outfit / Wings', price: 4.0 },
      { id: 'addon-rush', label: 'Priority Express (48–72 hrs)', price: 6.0 },
      { id: 'addon-commercial', label: 'Commercial Rights License', price: 15.0 },
    ],
    active: true,
    sortOrder: 1,
  },
  {
    id: 'comm-custom-chibi',
    slug: 'custom-chibi-icon',
    title: 'Custom Chibi Icon',
    subtitle: 'Original Pose, Props & Personalized Framing',
    description:
      'A fully custom-posed chibi icon crafted from scratch around your OC, persona, or favorite vibe—complete with bespoke expression, outfit details, and dreamy sticker-style lighting.',
    basePrice: 18.0,
    turnaroundDays: '5–7 days',
    sampleImages: ['/src/assets/images/theme_mushroom_dreams_1794020165115.jpg'],
    includedItems: [
      '2400 x 2400 px PNG + transparent cutout',
      'Custom pose & hand gesture tailored to your character',
      'Sketch approval before final lineart & pastel shading',
    ],
    addons: [
      { id: 'addon-pet', label: 'Small Pet / Companion Creature', price: 5.0 },
      { id: 'addon-matching', label: 'Matching Couple Icon Variant', price: 14.0 },
      { id: 'addon-sparkle', label: 'Simple Twinkle / Floating Sparkle Loop', price: 6.0 },
      { id: 'addon-commercial', label: 'Commercial Rights License', price: 18.0 },
    ],
    active: true,
    sortOrder: 2,
  },
  {
    id: 'comm-custom-illustration',
    slug: 'custom-icon-illustration',
    title: 'Custom Icon Illustration',
    subtitle: 'Detailed Dreamy Bust Portrait with Scenic Atmosphere',
    description:
      'Cheumeitzii’s signature painterly anime bust-up portrait—lush botanical framing, luminous eye detail, warm rim lighting, and rich atmospheric storytelling.',
    basePrice: 28.0,
    turnaroundDays: '7–14 days',
    sampleImages: ['/src/assets/images/commission_custom_icon_1796613192656.jpg'],
    includedItems: [
      '3000 x 3000 px lossless PNG at 300 DPI',
      'Detailed hair, floral / cottagecore framing & atmospheric lighting',
      'Color palette & sketch WIP checkpoints',
    ],
    addons: [
      { id: 'addon-scenic', label: 'Intricate Scenic / Cottage Background', price: 8.0 },
      { id: 'addon-extra-char', label: 'Extra Character in Frame', price: 20.0 },
      { id: 'addon-rush', label: 'Priority Turnaround (4–5 days)', price: 10.0 },
      { id: 'addon-commercial', label: 'Commercial Rights License', price: 25.0 },
    ],
    active: true,
    sortOrder: 3,
  },
  {
    id: 'comm-roblox-gfx',
    slug: 'glossy-roblox-gfx',
    title: 'Glossy Roblox GFX',
    subtitle: 'High-Gloss 3D Pastel Avatar Render with Rim Lighting',
    description:
      'Vibrant glossy 3D render of your Roblox avatar posed in a pastel studio environment with custom lighting, specular highlights, cute handheld props, and soft painted touch-ups.',
    basePrice: 15.0,
    turnaroundDays: '4–7 days',
    sampleImages: ['/src/assets/images/commission_roblox_gfx_1796613192999.jpg'],
    includedItems: [
      '2048 x 2048 px glossy render PNG (square or avatar crop)',
      'Custom studio lighting, specular gloss & sparkle overlays',
      '1 pose & lighting preview prior to final render',
    ],
    addons: [
      { id: 'addon-props', label: 'Custom 3D Props / Drinks / Plushies', price: 4.0 },
      { id: 'addon-duo', label: 'Duo / Bestie 2-Avatar Render', price: 10.0 },
      { id: 'addon-banner', label: 'Extra Widescreen Header / Banner Crop', price: 4.0 },
      { id: 'addon-commercial', label: 'Game Icon / Group Commercial License', price: 15.0 },
    ],
    active: true,
    sortOrder: 4,
  },
];

export const DEFAULT_PORTFOLIO_ARTWORKS = [
  {
    id: 'art-meadow-beret',
    title: 'Clover Meadow Sketchbook Afternoon',
    category: 'character-illustration',
    collectionName: 'Sweet Meadow Stories',
    imageUrl: '/src/assets/images/portfolio_character_meadow_1796613191770.jpg',
    caption: 'Warm afternoon walk with a well-loved sketchbook and strawberry beret.',
    description:
      'An original character illustration celebrating slow outdoor sketching days, soft cable-knit textures, and gentle dandelion light across rolling hills.',
    yearLabel: '2026',
    medium: 'Digital Illustration · Procreate & Clip Studio',
    featured: true,
    sortOrder: 1,
    status: 'published',
  },
  {
    id: 'art-studio-window',
    title: 'Morning Tea at the Cozy Desk',
    category: 'featured',
    collectionName: 'Cheumeitzii World',
    imageUrl: '/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg',
    caption: 'Where every little wallpaper and illustration starts—sunlit tea and a sleeping mushroom buddy.',
    description:
      'A personal studio scene capturing Cheumeitzii’s daily creative ritual: chamomile tea, soft pastel blooms, sketching tablet, and quiet cottagecore warmth.',
    yearLabel: '2026',
    medium: 'Scene Illustration · Pastel Cel Shading',
    featured: true,
    sortOrder: 2,
    status: 'published',
  },
  {
    id: 'art-camellia-portrait',
    title: 'Twilight Camellia Portrait Study',
    category: 'digital-illustration',
    collectionName: 'Floral Reveries',
    imageUrl: '/src/assets/images/commission_custom_icon_1796613192656.jpg',
    caption: 'Soft golden-hour rim light dancing over pink camellia blossoms and drifting petals.',
    description:
      'Painterly bust-up portrait study exploring luminous twilight gradients, delicate floral framing, and soft romantic hair rendering.',
    yearLabel: '2026',
    medium: 'Portrait Illustration · Painterly Digital',
    featured: true,
    sortOrder: 3,
    status: 'published',
  },
  {
    id: 'art-crescent-chibi',
    title: 'Goodnight Crescent Chibi',
    category: 'chibi',
    collectionName: 'Chibi Daydreams',
    imageUrl: '/src/assets/images/commission_chibi_ych_1796613191819.jpg',
    caption: 'Tiny lavender daisy hairclips and a sleepy golden moon plush.',
    description:
      'Part of the Chibi Daydreams series blending chunky cozy linework, pastel buttercream palettes, and twinkling storybook motifs.',
    yearLabel: '2026',
    medium: 'Chibi Character Art',
    featured: true,
    sortOrder: 4,
    status: 'published',
  },
  {
    id: 'art-berry-roblox-gfx',
    title: 'Strawberry Milk Bear Hoodie GFX',
    category: 'themed-gallery',
    collectionName: 'Glossy 3D Renders',
    imageUrl: '/src/assets/images/commission_roblox_gfx_1796613192999.jpg',
    caption: 'Glossy pastel studio render with iced strawberry milk and sparkly rims.',
    description:
      'Custom 3D stylized avatar render polished with soft studio bounce light, coquette ribbon details, and painted glow accents.',
    yearLabel: '2026',
    medium: '3D Glossy GFX & Painted Post',
    featured: false,
    sortOrder: 5,
    status: 'published',
  },
  {
    id: 'art-sleepy-garden',
    title: 'Chamomile Meadow Sanctuary',
    category: 'themed-gallery',
    collectionName: 'Sleepy Garden Series',
    imageUrl: '/src/assets/images/theme_sleepy_garden_1794020165839.jpg',
    caption: 'Quiet morning dew with garden snail friends and lilac fungi.',
    description:
      'Originally illustrated as part of the Sleepy Garden series—soft botanical textures crafted to bring calm to everyday desktop and phone screens.',
    yearLabel: '2026',
    medium: 'Environment & Character Illustration',
    featured: false,
    sortOrder: 6,
    status: 'published',
  },
  {
    id: 'art-mushroom-dreams',
    title: 'Starlit Mushroom Slumber',
    category: 'chibi',
    collectionName: 'Cozy Character Archive',
    imageUrl: '/src/assets/images/theme_mushroom_dreams_1794020165115.jpg',
    caption: 'Resting warmly beneath a spotted lavender cap.',
    description:
      'A nostalgic character illustration by Cheumeitzii (Mei), wrapping bedtime warmth and whimsical fairy lights into one dreamy scene.',
    yearLabel: '2026',
    medium: 'Mascot Illustration',
    featured: true,
    sortOrder: 7,
    status: 'published',
  },
  {
    id: 'art-firefly-fox',
    title: 'Midnight Firefly Hollow',
    category: 'digital-illustration',
    collectionName: 'Little Forest',
    imageUrl: '/src/assets/images/theme_mobile_forest_1794020166376.jpg',
    caption: 'Lantern fungi lighting a quiet mossy glen under deep twilight skies.',
    description:
      'Vertical illustration studying bioluminescent glow, cool midnight greens, and snug storybook woodland ambiance.',
    yearLabel: '2026',
    medium: 'Atmospheric Environment Illustration',
    featured: false,
    sortOrder: 8,
    status: 'published',
  },
];

export const DEFAULT_COMMISSION_QUEUE = [
  {
    id: 'comm-req-101',
    ticketNumber: 'CHM-101',
    packageId: 'comm-custom-illustration',
    packageTitle: 'Custom Icon Illustration',
    clientName: 'Mina R.',
    clientHandle: '@mi***_draws',
    clientEmail: '',
    preferredContact: 'instagram',
    selectedAddons: [{ id: 'addon-scenic', label: 'Intricate Scenic / Cottage Background', price: 8 }],
    estimatedTotal: 36,
    characterBrief: 'Floral twilight bust illustration.',
    referenceUrls: '',
    stage: 'coloring',
    progressPercent: 75,
    paymentStatus: 'paid',
    acceptedTerms: true,
    artistNotes: 'Final shading & petal highlights underway.',
    showInPublicQueue: true,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
  {
    id: 'comm-req-102',
    ticketNumber: 'CHM-102',
    packageId: 'comm-chibi-ych',
    packageTitle: 'Chibi Icon YCH',
    clientName: 'Sora K.',
    clientHandle: '@so***_cafe',
    clientEmail: '',
    preferredContact: 'discord',
    selectedAddons: [{ id: 'addon-prop', label: 'Custom Plushie / Teacup Prop', price: 3 }],
    estimatedTotal: 15,
    characterBrief: 'Pastel lavender hair chibi holding strawberry milk.',
    referenceUrls: '',
    stage: 'sketching',
    progressPercent: 45,
    paymentStatus: 'paid',
    acceptedTerms: true,
    artistNotes: 'Rough sketch approved—starting clean lineart.',
    showInPublicQueue: true,
    createdAt: '2026-12-04T14:20:00.000Z',
    updatedAt: '2026-12-06T12:15:00.000Z',
  },
  {
    id: 'comm-req-103',
    ticketNumber: 'CHM-103',
    packageId: 'comm-roblox-gfx',
    packageTitle: 'Glossy Roblox GFX',
    clientName: 'Hana L.',
    clientHandle: '@ha***_rbx',
    clientEmail: '',
    preferredContact: 'email',
    selectedAddons: [],
    estimatedTotal: 15,
    characterBrief: 'Coquette bear hoodie studio avatar render.',
    referenceUrls: '',
    stage: 'completed',
    progressPercent: 100,
    paymentStatus: 'paid',
    acceptedTerms: true,
    artistNotes: 'Delivered via email!',
    showInPublicQueue: true,
    createdAt: '2026-11-28T08:30:00.000Z',
    updatedAt: '2026-12-03T16:45:00.000Z',
  },
];

export const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    tag: 'New Release',
    title: 'Cheumeitzii Explore Gallery & Custom Commissions Now Open',
    summary:
      'Browse original illustrations in Explore, shop instant-download wallpapers and printable art, or claim one of 4 open custom commission slots.',
    dateLabel: 'December 2026',
    targetView: 'commissions',
    ctaLabel: 'View Commission Slots',
  },
  {
    id: 'ann-2',
    tag: 'Shop Update',
    title: 'Digital Stationery & Holiday Bundles Ready for Instant Download',
    summary:
      'New hyperlinked journals, study trackers, and complete wallpaper bundles unlock automatically via PayPal, cards, GCash QR, and Maya QR.',
    dateLabel: 'December 2026',
    targetView: 'shop',
    ctaLabel: 'Visit the Shop',
  },
];
