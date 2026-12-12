import type {
  WebsiteSettings,
  CarouselSlide,
  Product,
  Collection,
  DiscountCode,
  ThemeBundle,
  PortfolioArtwork,
  CommissionPackage,
  CommissionSettings,
  CommissionQueueEntry,
  SiteAnnouncement,
  LegalPageContent,
} from "../types/index.ts";

export const initialSettings: WebsiteSettings = {
  "storeName": "Cheumeitzii",
  "tagline": "Cozy worlds, dreamy illustrations & digital treasures by Mei ♡",
  "contactEmail": "shop.sleepyshroom@gmail.com",
  "currency": "USD",
  "currencySymbol": "$",
  "heroHeadline": "Cozy worlds & dreamy art for every screen.",
  "heroSupportingText": "Welcome to Mei’s personal illustration studio. Explore original artwork, download cozy wallpapers and digital stationery, or commission a custom piece made with love.",
  "heroPrimaryBtnText": "Explore Portfolio",
  "heroSecondaryBtnText": "Visit Digital Shop",
  "heroImage": "/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg",
  "brandIntroHeading": "A cozy creative corner by Mei ♡",
  "brandIntroText": "Cheumeitzii is Mei’s personal illustration world—a warm, dreamy space filled with cute characters, gentle digital stationery, and cozy art made to brighten your everyday screens.",
  "showHero": true,
  "showCarousel": true,
  "showDesktopSection": true,
  "showMobileSection": true,
  "showBrandIntro": true,
  "stationeryCategoryVisibility": {
    "digital-notes": true,
    "digital-journals": false,
    "calendars-schedules": false,
    "to-do-lists": true,
    "habit-mood-trackers": false,
    "digital-stickers": true,
    "budget-planners": false
  },
  "searchFilterSettings": {
    "wallpapers": {
      "sidebarTitle": "Search Filter",
      "showSearchBar": true,
      "searchPlaceholder": "Search themes, icons, bundles...",
      "showLandingCardsWhenIdle": true,
      "showDeviceBar": true,
      "allScreensLabel": "All Screens",
      "showDesktopFilter": true,
      "desktopLabel": "Desktop",
      "showPhoneFilter": true,
      "phoneLabel": "Phone",
      "showTabletFilter": true,
      "tabletLabel": "Tablet",
      "showIconsFilter": true,
      "iconsLabel": "Icons",
      "iconsSidebarLabel": "Icons (All Themes)",
      "showBundlesFilter": true,
      "bundlesLabel": "Bundles",
      "showFreebiesFilter": true,
      "freebiesLabel": "Freebies",
      "showThemesGroup": true,
      "themesGroupTitle": "Themes & Collections",
      "allThemesLabel": "All Themes",
      "hiddenThemeSlugs": [],
      "customTags": [],
      "showIconsBundlesGroup": true,
      "iconsBundlesGroupTitle": "Icons & Bundles",
      "showPriceFilter": true,
      "priceFilterLabel": "Max Price",
      "showSortDropdown": true,
      "defaultSort": "newest"
    },
    "stationery": {
      "sidebarTitle": "Refine Catalog",
      "showSearchBar": true,
      "searchPlaceholder": "Search planners, notebooks, stickers...",
      "showCategoryBar": true,
      "allItemsLabel": "All Items",
      "showThemesGroup": true,
      "themesGroupTitle": "Themes",
      "allThemesLabel": "All Themes",
      "hiddenThemes": [],
      "customTags": [],
      "showPriceFilter": true,
      "priceFilterLabel": "Max Price",
      "showSortDropdown": true,
      "defaultSort": "newest"
    },
    "collectionDetail": {
      "sidebarTitle": "Filter Collection",
      "showSearchBar": true,
      "searchPlaceholder": "Search inside collection...",
      "showCategoryBar": true,
      "showHighlightsGroup": true,
      "highlightsGroupTitle": "Highlights & Offers",
      "showOnSaleToggle": true,
      "onSaleLabel": "On Sale Only",
      "showBundlesToggle": true,
      "bundlesOnlyLabel": "Theme Bundles Only",
      "showProductTypeGroup": true,
      "productTypeGroupTitle": "Product Type",
      "showPriceFilter": true,
      "priceFilterLabel": "Maximum Price",
      "showSortDropdown": true,
      "defaultSort": "featured"
    },
    "exploreAndHome": {
      "showHomeShopTabs": true,
      "homeTabFeaturedLabel": "Featured",
      "homeTabWallpapersLabel": "Wallpapers",
      "homeTabStationeryLabel": "Stationery",
      "homeTabFreebiesLabel": "Freebies",
      "showExploreSearchBar": true,
      "exploreSearchPlaceholder": "Search illustrations, characters, mediums...",
      "showExploreCategoryTabs": true,
      "hiddenExploreCategories": [],
      "exploreCategoryLabels": {
        "all": "All Works",
        "featured": "Featured",
        "digital-illustration": "Digital Illustrations",
        "character-illustration": "Character Art",
        "chibi": "Chibi",
        "themed-gallery": "Themed Galleries"
      }
    }
  },
  "paymentProviders": {
    "paypalEnabled": true,
    "paypalAllowCards": true,
    "testMode": false,
    "googlePayEnabled": false,
    "googlePayMerchantId": "",
    "googlePayMerchantName": "Cheumeitzii",
    "gcashEnabled": true,
    "gcashQrImage": "",
    "gcashAccountName": "",
    "gcashAccountNumber": "",
    "gcashInstructions": "Open your GCash app, scan the QR code or send the exact PHP amount, then enter your 13-digit GCash Reference No. below.",
    "mayaEnabled": true,
    "mayaQrImage": "",
    "mayaAccountName": "",
    "mayaAccountNumber": "",
    "mayaInstructions": "Open your Maya app, scan the QR code or transfer the exact PHP amount, then enter your Maya Reference ID below.",
    "phpExchangeRate": 56.5
  },
  "socialMedia": {
    "pinterest": { "enabled": true, "url": "https://ph.pinterest.com/FreecafeDecals/" },
    "instagram": { "enabled": true, "url": "https://www.instagram.com/meitzii.art" },
    "linktree": { "enabled": true, "url": "https://linktr.ee/Cheumeitzii" },
    "kofi": { "enabled": true, "url": "https://ko-fi.com/cheumeitzii" },
    "tiktok": { "enabled": false, "url": "" },
    "facebook": { "enabled": false, "url": "" }
  },
  "aboutMe": {
    "heading": "Hello, welcome to Cheumeitzii!",
    "introduction": "Hi, I'm Mei (Mei.tzii ♡)—the digital artist and illustrator behind Cheumeitzii!\nI’m a freelance digital artist and graphic designer who loves creating cozy worlds, whimsical characters, and dreamy little scenes. Every illustration, wallpaper, and digital stationery set here is crafted to bring quiet warmth to your everyday screens.\n\nThank you for visiting my creative world and supporting my dream of making cute, heartfelt art!",
    "whyStarted": "In a world that can often feel rushed and noisy, I wanted our phones, tablets, and laptops to be calming sanctuaries. Each illustration starts with quiet pencil sketches, gentle forest creatures, and soothing pastel hues that bring peaceful moments throughout your day.",
    "designInspiration": "Inspired by gentle Japanese stationery, quiet rainy mornings, fairy-tale moss gardens, and the warmth of a hot cup of tea. Every digital download is crafted with care, high pixel density, and subtle grain textures that feel like real paper.",
    "profileImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
  },
  "aboutPortfolio": {
    "sectionTitle": "Creative Portfolio",
    "categories": [
      {
        "id": "illustrations",
        "name": "Illustrations",
        "visible": true,
        "sortOrder": 1,
        "items": [
          {
            "id": "abp-ill-1",
            "title": "Clover Meadow Sketchbook Afternoon",
            "imageUrl": "/src/assets/images/portfolio_character_meadow_1796613191770.jpg",
            "sortOrder": 1
          },
          {
            "id": "abp-ill-2",
            "title": "Twilight Camellia Portrait",
            "imageUrl": "/src/assets/images/commission_custom_icon_1796613192656.jpg",
            "sortOrder": 2
          },
          {
            "id": "abp-ill-3",
            "title": "Goodnight Crescent Chibi",
            "imageUrl": "/src/assets/images/commission_chibi_ych_1796613191819.jpg",
            "sortOrder": 3
          }
        ]
      },
      {
        "id": "gfx",
        "name": "GFX",
        "visible": true,
        "sortOrder": 2,
        "items": [
          {
            "id": "abp-gfx-1",
            "title": "Strawberry Milk Bear Hoodie GFX",
            "imageUrl": "/src/assets/images/commission_roblox_gfx_1796613192999.jpg",
            "sortOrder": 1
          },
          {
            "id": "abp-gfx-2",
            "title": "Starlit Mushroom Studio Render",
            "imageUrl": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
            "sortOrder": 2
          }
        ]
      },
      {
        "id": "graphic-design",
        "name": "Graphic Design",
        "visible": true,
        "sortOrder": 3,
        "items": [
          {
            "id": "abp-gd-1",
            "title": "Cozy Desk Stationery Suite",
            "imageUrl": "/src/assets/images/stationery_homepage_feature_1794968172632.jpg",
            "sortOrder": 1
          },
          {
            "id": "abp-gd-2",
            "title": "Pastel Botanical Journal Layout",
            "imageUrl": "/src/assets/images/stationery_notes_journal_1794967640146.jpg",
            "sortOrder": 2
          },
          {
            "id": "abp-gd-3",
            "title": "Soft Meadow Sticker Sheet",
            "imageUrl": "/src/assets/images/stationery_digital_stickers_1794967641996.jpg",
            "sortOrder": 3
          }
        ]
      }
    ]
  },
  "returnPolicy": {
    "title": "Digital Goods Return & Refund Policy",
    "lastUpdated": "December 2026",
    "content": "## 1. Digital Download Nature\nAll products available on Cheumeitzii are digital downloads (PNG, HEIC, and high-resolution ZIP archives). Because digital files are delivered immediately upon order completion and cannot be returned physically, all sales are generally final.\n\n## 2. Instant Download Access\nOnce payment is completed, you receive instant download links on your confirmation screen, an email receipt with your secure download token, and permanent access inside your customer account.\n\n## 3. Duplicate Purchases\nAccidentally purchase the exact same wallpaper twice? No worries! Contact us within 14 days with your order numbers, and we will happily refund the duplicate transaction.\n\n## 4. Damaged or Corrupted Files\nIn the rare event that a downloaded file is corrupted or fails to unpack, please email us right away. We will immediately reissue fresh, verified download files or provide direct links.\n\n## 5. Device Compatibility Assistance\nIf you need help setting up your wallpaper on a specific iOS, Android, macOS, or Windows device, reach out anytime! We provide step-by-step setup guides for both Lock Screens and Home Screens.\n\n## 6. How to Contact Us\nFor any questions or assistance with your order, email us at shop.sleepyshroom@gmail.com or use our Contact Form. We typically respond within 24-48 hours."
  }
};

export const initialCarouselSlides: CarouselSlide[] = [
  {
    "id": "slide-1",
    "themeTitle": "Mushroom Dreams",
    "description": "Under a starry pastel cap, dream away the busy day in peace and warmth.",
    "imageUrl": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "linkDestination": "/collections?theme=Mushroom+Dreams",
    "exploreButtonText": "Explore Theme",
    "order": 1,
    "visible": true,
    "status": "published"
  },
  {
    "id": "slide-2",
    "themeTitle": "Sleepy Garden",
    "description": "Gentle snail friends, chamomile blooms, and morning mist in the quiet meadow.",
    "imageUrl": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "linkDestination": "/collections?theme=Sleepy+Garden",
    "exploreButtonText": "Explore Theme",
    "order": 2,
    "visible": true,
    "status": "published"
  },
  {
    "id": "slide-3",
    "themeTitle": "Cozy Autumn",
    "description": "Crisp falling golden leaves, miniature mushroom roofs, and warm acorn tea.",
    "imageUrl": "/src/assets/images/theme_cozy_autumn_1794020166366.jpg",
    "linkDestination": "/collections?theme=Cozy+Autumn",
    "exploreButtonText": "Explore Theme",
    "order": 3,
    "visible": true,
    "status": "published"
  },
  {
    "id": "slide-4",
    "themeTitle": "Little Forest",
    "description": "Soft mossy paths guided by glowing lantern fungi and resting woodland friends.",
    "imageUrl": "/src/assets/images/theme_mobile_forest_1794020166376.jpg",
    "linkDestination": "/collections?theme=Little+Forest",
    "exploreButtonText": "Explore Theme",
    "order": 4,
    "visible": true,
    "status": "published"
  },
  {
    "id": "slide-5",
    "themeTitle": "Dreamy Pastels",
    "description": "Soothing lavender gradients, hand-drawn sparkles, and soft whimsical clouds.",
    "imageUrl": "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg",
    "linkDestination": "/collections?theme=Dreamy+Pastels",
    "exploreButtonText": "Explore Theme",
    "order": 5,
    "visible": true,
    "status": "published"
  }
];

export const initialProducts: Product[] = [
  {
    "id": "prod-ghost-desktop",
    "title": "Ghost Lantern Stroll Desktop 6K",
    "slug": "ghost-lantern-stroll-desktop",
    "description": "A cozy baby ghost carrying a warm acorn lantern under a starlit canopy. High pixel density master illustration for iMac, MacBook, and Windows widescreen monitors.",
    "price": 4.5,
    "compareAtPrice": 6,
    "theme": "Little Ghost",
    "collection": "Little Ghost Whispers",
    "collectionId": "col-ghost",
    "category": "desktop",
    "productType": "wallpaper",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "6K Retina (6016 x 3384)",
      "4K UHD (3840 x 2160)",
      "Ultrawide 21:9"
    ],
    "fileFormat": "Lossless 300 DPI PNG & ZIP",
    "fileSize": "32.4 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Ultrawide 21:9 Wallpaper",
      "Display P3 Color Profile",
      "Personal License"
    ],
    "images": [
      "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 96,
    "status": "published",
    "createdAt": "2026-11-05T12:00:00.000Z",
    "downloadFileName": "sleepyshroom_ghost_lantern_desktop_6k.zip",
    "downloadCount": 342,
    "recentDownloadTime": "12m ago"
  },
  {
    "id": "prod-ghost-mobile",
    "title": "Baby Ghost Pumpkin Patch Phone & Tablet",
    "slug": "baby-ghost-pumpkin-patch-mobile",
    "description": "Adorable smiling baby ghost surrounded by miniature pumpkins and glowing moss. Specially formatted with Lock Screen clock depth headroom.",
    "price": 3.5,
    "compareAtPrice": 5,
    "theme": "Little Ghost",
    "collection": "Little Ghost Whispers",
    "collectionId": "col-ghost",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone 12–16 Pro Max (1290 x 2796)",
      "Samsung OLED",
      "iPad Pro (2048 x 2732)"
    ],
    "fileFormat": "Lossless 300 DPI PNG",
    "fileSize": "24.1 MB",
    "whatsIncluded": [
      "Phone Lock Screen Wallpaper",
      "Phone Home Screen Wallpaper",
      "Tablet Edition",
      "Setup Guide"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 94,
    "status": "published",
    "createdAt": "2026-11-05T12:00:00.000Z",
    "downloadFileName": "sleepyshroom_baby_ghost_mobile_tablet.zip",
    "downloadCount": 418,
    "recentDownloadTime": "4m ago"
  },
  {
    "id": "prod-ghost-icons",
    "title": "Ghost & Pumpkin Cozy App Icons (48 Icons)",
    "slug": "ghost-pumpkin-app-icons",
    "description": "Transform your phone and desktop home screen with 48 hand-drawn app icons featuring cozy ghosties, acorn lanterns, and pastel pumpkins.",
    "price": 4,
    "compareAtPrice": 6,
    "theme": "Little Ghost",
    "collection": "Little Ghost Whispers",
    "collectionId": "col-ghost",
    "category": "icon_pack",
    "productType": "icon_pack",
    "deviceTypes": [
      "mobile",
      "desktop",
      "tablet"
    ],
    "resolutions": [
      "512 x 512 App Icons (PNG)",
      "Mac ICNS + Windows ICO format"
    ],
    "fileFormat": "PNG, ICNS, ICO in ZIP",
    "fileSize": "18.6 MB",
    "whatsIncluded": [
      "48 Hand-drawn App Icons",
      "Matching Widget Backgrounds",
      "Easy 2-Minute Setup Video Guide"
    ],
    "images": [
      "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg"
    ],
    "featured": false,
    "isNew": true,
    "popularity": 88,
    "status": "published",
    "createdAt": "2026-11-05T12:00:00.000Z",
    "downloadFileName": "sleepyshroom_ghost_app_icons_pack.zip",
    "downloadCount": 195,
    "recentDownloadTime": "2h ago"
  },
  {
    "id": "prod-ghost-bundle",
    "title": "The Complete Little Ghost Collection Set",
    "slug": "complete-little-ghost-set",
    "description": "The all-in-one cozy ghost set: 6K Desktop Wallpapers, Phone & Tablet Lock Screens, and 48 Matching App Icons with 41% bundle savings.",
    "price": 7.99,
    "compareAtPrice": 13.5,
    "theme": "Little Ghost",
    "collection": "Little Ghost Whispers",
    "collectionId": "col-ghost",
    "category": "bundle",
    "productType": "bundle",
    "isBundle": true,
    "bundleItemCount": 3,
    "bundleProductIds": [
      "prod-ghost-desktop",
      "prod-ghost-mobile",
      "prod-ghost-icons"
    ],
    "bundleSavingsPercent": 41,
    "deviceTypes": [
      "desktop",
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "6K Desktop",
      "iPhone Retina",
      "iPad",
      "512x512 Icons"
    ],
    "fileFormat": "Lossless PNG & Master ZIP Archive",
    "fileSize": "75.1 MB",
    "whatsIncluded": [
      "6K Desktop Wallpapers",
      "Phone & Tablet Wallpapers",
      "48 App Icons Pack",
      "Personal License"
    ],
    "images": [
      "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 100,
    "status": "published",
    "createdAt": "2026-11-05T12:00:00.000Z",
    "downloadFileName": "sleepyshroom_complete_little_ghost_bundle.zip",
    "downloadCount": 521,
    "recentDownloadTime": "just now"
  },
  {
    "id": "prod-cottage-desktop",
    "title": "Mushroom Cottage Morning Mist Desktop 6K",
    "slug": "mushroom-cottage-morning-mist-desktop",
    "description": "Storybook stone chimney cottage nestled in blooming clover and wild morning mist. Peaceful sanctuary for your monitor.",
    "price": 4.5,
    "compareAtPrice": 6,
    "theme": "Cottagecore",
    "collection": "Cottagecore Haven",
    "collectionId": "col-cottagecore",
    "category": "desktop",
    "productType": "wallpaper",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "6K Retina (6016 x 3384)",
      "4K UHD",
      "Ultrawide 21:9"
    ],
    "fileFormat": "Lossless 300 DPI PNG",
    "fileSize": "34.2 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Ultrawide 21:9 Version",
      "Warm Color Profile"
    ],
    "images": [
      "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 97,
    "status": "published",
    "createdAt": "2026-11-04T10:00:00.000Z",
    "downloadFileName": "sleepyshroom_cottage_morning_mist_desktop.zip",
    "downloadCount": 388,
    "recentDownloadTime": "15m ago"
  },
  {
    "id": "prod-cottage-mobile",
    "title": "Forest Tea Party Phone & Tablet",
    "slug": "forest-tea-party-mobile",
    "description": "A steaming mug of floral tea and freshly picked wild berries in a quiet mossy grove. Calibrated for all phones and tablets.",
    "price": 3.5,
    "compareAtPrice": 5,
    "theme": "Cottagecore",
    "collection": "Cottagecore Haven",
    "collectionId": "col-cottagecore",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone 12–16 Pro Max",
      "iPad Pro",
      "Samsung Galaxy"
    ],
    "fileFormat": "Lossless PNG",
    "fileSize": "22.8 MB",
    "whatsIncluded": [
      "Phone Lock Screen",
      "Phone Home Screen (Blur)",
      "Tablet Edition"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 93,
    "status": "published",
    "createdAt": "2026-11-04T10:00:00.000Z",
    "downloadFileName": "sleepyshroom_forest_tea_party_mobile.zip",
    "downloadCount": 462,
    "recentDownloadTime": "23m ago"
  },
  {
    "id": "prod-cottage-icons",
    "title": "Cottage Wooden & Floral App Icons (56 Icons)",
    "slug": "cottage-wooden-app-icons",
    "description": "56 aesthetic cottagecore app icons including mushroom teacups, honey jars, wooden books, and chamomile blossoms.",
    "price": 4.5,
    "compareAtPrice": 6.5,
    "theme": "Cottagecore",
    "collection": "Cottagecore Haven",
    "collectionId": "col-cottagecore",
    "category": "icon_pack",
    "productType": "icon_pack",
    "deviceTypes": [
      "mobile",
      "desktop",
      "tablet"
    ],
    "resolutions": [
      "512 x 512 PNG Icons",
      "Mac ICNS + Windows ICO"
    ],
    "fileFormat": "PNG & ICO in ZIP",
    "fileSize": "21.0 MB",
    "whatsIncluded": [
      "56 App Icons",
      "12 Wallpaper Widgets",
      "Setup Instructions"
    ],
    "images": [
      "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
    ],
    "featured": false,
    "isNew": true,
    "popularity": 89,
    "status": "published",
    "createdAt": "2026-11-04T10:00:00.000Z",
    "downloadFileName": "sleepyshroom_cottage_icons_56pack.zip",
    "downloadCount": 210,
    "recentDownloadTime": "1h ago"
  },
  {
    "id": "prod-cottage-bundle",
    "title": "The Complete Cottagecore Haven Set",
    "slug": "complete-cottagecore-haven-set",
    "description": "The complete cottagecore sanctuary: 6K Desktop Wallpaper, Phone & Tablet Lock Screens, and 56 Wooden App Icons with 39% savings.",
    "price": 8.5,
    "compareAtPrice": 14,
    "theme": "Cottagecore",
    "collection": "Cottagecore Haven",
    "collectionId": "col-cottagecore",
    "category": "bundle",
    "productType": "bundle",
    "isBundle": true,
    "bundleItemCount": 3,
    "bundleProductIds": [
      "prod-cottage-desktop",
      "prod-cottage-mobile",
      "prod-cottage-icons"
    ],
    "bundleSavingsPercent": 39,
    "deviceTypes": [
      "desktop",
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "6K Desktop",
      "iPhone Retina",
      "iPad",
      "512x512 Icons"
    ],
    "fileFormat": "Lossless PNG & Master ZIP Archive",
    "fileSize": "78.0 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Phone & Tablet Wallpapers",
      "56 App Icons Pack",
      "Personal License"
    ],
    "images": [
      "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 99,
    "status": "published",
    "createdAt": "2026-11-04T10:00:00.000Z",
    "downloadFileName": "sleepyshroom_complete_cottagecore_bundle.zip",
    "downloadCount": 489,
    "recentDownloadTime": "8m ago"
  },
  {
    "id": "prod-straw-desktop",
    "title": "Wild Strawberry Meadow Sunrise Desktop 6K",
    "slug": "wild-strawberry-meadow-sunrise-desktop",
    "description": "Gentle pastel pink morning light washing over a sweet wild strawberry patch with dew drops on fresh leaves.",
    "price": 4.5,
    "compareAtPrice": 6,
    "theme": "Strawberry",
    "collection": "Strawberry Patch Dreams",
    "collectionId": "col-strawberry",
    "category": "desktop",
    "productType": "wallpaper",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "6K Retina (6016 x 3384)",
      "4K UHD",
      "Ultrawide 21:9"
    ],
    "fileFormat": "Lossless 300 DPI PNG",
    "fileSize": "31.5 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Ultrawide Edition",
      "Color Calibrated PNG"
    ],
    "images": [
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 95,
    "status": "published",
    "createdAt": "2026-11-03T09:00:00.000Z",
    "downloadFileName": "sleepyshroom_strawberry_meadow_desktop.zip",
    "downloadCount": 312,
    "recentDownloadTime": "33m ago"
  },
  {
    "id": "prod-straw-mobile",
    "title": "Sweet Berry Field Mice Phone & Tablet",
    "slug": "sweet-berry-field-mice-mobile",
    "description": "A tiny sleepy field mouse curled up under a strawberry leaf. Soft blush tones with clear clock space.",
    "price": 3.5,
    "compareAtPrice": 5,
    "theme": "Strawberry",
    "collection": "Strawberry Patch Dreams",
    "collectionId": "col-strawberry",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone 12–16 Pro Max",
      "iPad Pro",
      "Samsung Galaxy"
    ],
    "fileFormat": "Lossless PNG",
    "fileSize": "23.0 MB",
    "whatsIncluded": [
      "Phone Lock Screen",
      "Phone Home Screen",
      "Tablet Wallpaper"
    ],
    "images": [
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 91,
    "status": "published",
    "createdAt": "2026-11-03T09:00:00.000Z",
    "downloadFileName": "sleepyshroom_sweet_berry_mobile.zip",
    "downloadCount": 379,
    "recentDownloadTime": "45m ago"
  },
  {
    "id": "prod-straw-icons",
    "title": "Strawberry Milk Pastel App Icons (48 Icons)",
    "slug": "strawberry-milk-app-icons",
    "description": "48 sweet strawberry and cream app icons with matching widgets for your aesthetic phone home screen.",
    "price": 4,
    "compareAtPrice": 6,
    "theme": "Strawberry",
    "collection": "Strawberry Patch Dreams",
    "collectionId": "col-strawberry",
    "category": "icon_pack",
    "productType": "icon_pack",
    "deviceTypes": [
      "mobile",
      "desktop",
      "tablet"
    ],
    "resolutions": [
      "512 x 512 PNG Icons",
      "Mac ICNS + Windows ICO"
    ],
    "fileFormat": "PNG in ZIP",
    "fileSize": "19.2 MB",
    "whatsIncluded": [
      "48 App Icons",
      "8 Widget Photos",
      "Installation Guide"
    ],
    "images": [
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
    ],
    "featured": false,
    "isNew": true,
    "popularity": 87,
    "status": "published",
    "createdAt": "2026-11-03T09:00:00.000Z",
    "downloadFileName": "sleepyshroom_strawberry_icons_pack.zip",
    "downloadCount": 164,
    "recentDownloadTime": "3h ago"
  },
  {
    "id": "prod-straw-bundle",
    "title": "The Complete Strawberry Patch Dreams Set",
    "slug": "complete-strawberry-patch-dreams-set",
    "description": "Full strawberry collection: 6K Desktop Wallpaper, Phone & Tablet Lock Screens, and 48 Strawberry Milk App Icons with 39% savings.",
    "price": 7.99,
    "compareAtPrice": 13,
    "theme": "Strawberry",
    "collection": "Strawberry Patch Dreams",
    "collectionId": "col-strawberry",
    "category": "bundle",
    "productType": "bundle",
    "isBundle": true,
    "bundleItemCount": 3,
    "bundleProductIds": [
      "prod-straw-desktop",
      "prod-straw-mobile",
      "prod-straw-icons"
    ],
    "bundleSavingsPercent": 39,
    "deviceTypes": [
      "desktop",
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "6K Desktop",
      "iPhone Retina",
      "iPad",
      "512x512 Icons"
    ],
    "fileFormat": "Lossless PNG & Master ZIP Archive",
    "fileSize": "73.7 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Phone & Tablet Wallpapers",
      "48 App Icons Pack",
      "Personal License"
    ],
    "images": [
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 98,
    "status": "published",
    "createdAt": "2026-11-03T09:00:00.000Z",
    "downloadFileName": "sleepyshroom_complete_strawberry_bundle.zip",
    "downloadCount": 412,
    "recentDownloadTime": "19m ago"
  },
  {
    "id": "prod-cloudy-desktop",
    "title": "Rainy Afternoon Window Raindrops Desktop 6K",
    "slug": "rainy-afternoon-window-desktop",
    "description": "Gentle raindrops on a cozy cottage pane, overlooking misty fir pines and distant foggy hills.",
    "price": 4.5,
    "compareAtPrice": 6,
    "theme": "Cloudy Day",
    "collection": "Cloudy Day Comfort",
    "collectionId": "col-cloudy-day",
    "category": "desktop",
    "productType": "wallpaper",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "6K Retina (6016 x 3384)",
      "4K UHD",
      "Ultrawide 21:9"
    ],
    "fileFormat": "Lossless 300 DPI PNG",
    "fileSize": "33.1 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Ultrawide 21:9 Edition",
      "Color Calibrated PNG"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": true,
    "isNew": false,
    "popularity": 92,
    "status": "published",
    "createdAt": "2026-10-28T14:00:00.000Z",
    "downloadFileName": "sleepyshroom_cloudy_window_desktop.zip",
    "downloadCount": 298,
    "recentDownloadTime": "55m ago"
  },
  {
    "id": "prod-cloudy-mobile",
    "title": "Drizzly Morning Chamomile Phone & Tablet",
    "slug": "drizzly-morning-chamomile-mobile",
    "description": "Rainy comfort for your pocket screen. A sleepy snail resting beneath a cozy yellow umbrella with tea.",
    "price": 3.5,
    "compareAtPrice": 5,
    "theme": "Cloudy Day",
    "collection": "Cloudy Day Comfort",
    "collectionId": "col-cloudy-day",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone 12–16 Pro Max",
      "iPad Pro",
      "Samsung Galaxy"
    ],
    "fileFormat": "Lossless PNG",
    "fileSize": "22.4 MB",
    "whatsIncluded": [
      "Phone Lock Screen",
      "Phone Home Screen",
      "Tablet Wallpaper"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": false,
    "isNew": false,
    "popularity": 90,
    "status": "published",
    "createdAt": "2026-10-28T14:00:00.000Z",
    "downloadFileName": "sleepyshroom_drizzly_chamomile_mobile.zip",
    "downloadCount": 350,
    "recentDownloadTime": "1h ago"
  },
  {
    "id": "prod-cloudy-icons",
    "title": "Raindrop & Cloud Cozy App Icons (48 Icons)",
    "slug": "raindrop-cloud-app-icons",
    "description": "48 rainy day themed pastel icons featuring little clouds, umbrellas, teacups, and gentle droplets.",
    "price": 4,
    "compareAtPrice": 6,
    "theme": "Cloudy Day",
    "collection": "Cloudy Day Comfort",
    "collectionId": "col-cloudy-day",
    "category": "icon_pack",
    "productType": "icon_pack",
    "deviceTypes": [
      "mobile",
      "desktop",
      "tablet"
    ],
    "resolutions": [
      "512 x 512 PNG Icons",
      "Mac ICNS + Windows ICO"
    ],
    "fileFormat": "PNG in ZIP",
    "fileSize": "17.8 MB",
    "whatsIncluded": [
      "48 App Icons",
      "Matching Rainy Widgets",
      "Setup Instructions"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": false,
    "isNew": false,
    "popularity": 86,
    "status": "published",
    "createdAt": "2026-10-28T14:00:00.000Z",
    "downloadFileName": "sleepyshroom_cloudy_icons_pack.zip",
    "downloadCount": 145,
    "recentDownloadTime": "4h ago"
  },
  {
    "id": "prod-cloudy-bundle",
    "title": "The Complete Cloudy Day Comfort Set",
    "slug": "complete-cloudy-day-comfort-set",
    "description": "The rainy day collection: 6K Desktop Wallpaper, Phone & Tablet Lock Screens, and 48 Cozy Raindrop Icons with 41% savings.",
    "price": 7.99,
    "compareAtPrice": 13.5,
    "theme": "Cloudy Day",
    "collection": "Cloudy Day Comfort",
    "collectionId": "col-cloudy-day",
    "category": "bundle",
    "productType": "bundle",
    "isBundle": true,
    "bundleItemCount": 3,
    "bundleProductIds": [
      "prod-cloudy-desktop",
      "prod-cloudy-mobile",
      "prod-cloudy-icons"
    ],
    "bundleSavingsPercent": 41,
    "deviceTypes": [
      "desktop",
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "6K Desktop",
      "iPhone Retina",
      "iPad",
      "512x512 Icons"
    ],
    "fileFormat": "Lossless PNG & Master ZIP Archive",
    "fileSize": "73.3 MB",
    "whatsIncluded": [
      "6K Desktop Wallpaper",
      "Phone & Tablet Wallpapers",
      "48 App Icons Pack",
      "Personal License"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": true,
    "isNew": false,
    "popularity": 97,
    "status": "published",
    "createdAt": "2026-10-28T14:00:00.000Z",
    "downloadFileName": "sleepyshroom_complete_cloudy_bundle.zip",
    "downloadCount": 395,
    "recentDownloadTime": "14m ago"
  },
  {
    "id": "prod-free-2",
    "title": "Acorn Lantern Lullaby (Freebie Wallpaper)",
    "slug": "acorn-lantern-lullaby-freebie",
    "description": "A darling free mobile and tablet wallpaper. A gentle baby mushroom curled up with a glowing acorn lantern and friendly fireflies in a quiet fairytale forest. Beautiful on iPhone & Android lock screens.",
    "price": 0,
    "compareAtPrice": 3.5,
    "isFree": true,
    "theme": "Little Forest",
    "collection": "Free Wallpapers",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone 12–16 Pro Max",
      "Samsung Galaxy / Android OLED",
      "iPad / Tablet Portrait (2048 x 2732)"
    ],
    "fileFormat": "Lossless PNG (300 DPI) with Lock Screen depth space",
    "fileSize": "12.8 MB",
    "whatsIncluded": [
      "Mobile Lock Screen Wallpaper",
      "Mobile Home Screen Wallpaper (Subtle Blur Variant)",
      "Tablet Portrait Wallpaper",
      "Personal Use License"
    ],
    "images": [
      "/src/assets/images/free_mobile_sprout_1794024694152.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 99,
    "downloadCount": 2316,
    "recentDownloadTime": "just now",
    "status": "published",
    "createdAt": "2026-11-06T18:30:00.000Z",
    "downloadFileName": "sleepyshroom_freebie_acorn_lullaby_mobile.jpg",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "collectionId": "col-freebies"
  },
  {
    "id": "prod-free-1",
    "title": "Little Clover Nap (Freebie Wallpaper)",
    "slug": "little-clover-nap-freebie",
    "description": "A sweet free gift for you! A tiny sleepy red mushroom napping peacefully under a giant clover leaf in a sunlit mossy glade. Completely free to download in crisp 4K UHD.",
    "price": 0,
    "compareAtPrice": 5,
    "isFree": true,
    "theme": "Mushroom Dreams",
    "collection": "Free Wallpapers",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "4K UHD (3840 x 2160)",
      "5K Retina (5120 x 2880)",
      "Full HD (1920 x 1080)"
    ],
    "fileFormat": "Lossless PNG (300 DPI)",
    "fileSize": "14.2 MB",
    "whatsIncluded": [
      "Full 4K Desktop Wallpaper (16:9)",
      "MacBook Retina Edition",
      "Personal Use License",
      "Cozy Setup Guide"
    ],
    "images": [
      "/src/assets/images/free_desktop_nap_1794024679756.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 100,
    "downloadCount": 2500,
    "recentDownloadTime": "just now",
    "status": "published",
    "createdAt": "2026-11-06T18:00:00.000Z",
    "downloadFileName": "sleepyshroom_freebie_clover_nap_desktop.jpg",
    "category": "desktop",
    "productType": "wallpaper",
    "collectionId": "col-freebies"
  },
  {
    "id": "prod-desktop-1",
    "title": "Sleepy Garden Sanctuary Wallpaper",
    "slug": "sleepy-garden-sanctuary",
    "description": "A soothing sanctuary for your computer screen. Features hand-drawn chamomile blooms, sleeping snail companions, gentle morning dew, and soft lavender mushrooms.",
    "price": 4.5,
    "compareAtPrice": 6,
    "theme": "Sleepy Garden",
    "collection": "Pastel Garden",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "4K UHD (3840 x 2160)",
      "5K Retina (5120 x 2880)",
      "Ultrawide (3440 x 1440)",
      "MacBook / Laptop (2560 x 1600)"
    ],
    "fileFormat": "High-res lossless PNG (300 DPI) + 16-bit color profile",
    "fileSize": "38.4 MB (ZIP archive with 4 resolution variations)",
    "whatsIncluded": [
      "4K Desktop Wallpaper (16:9)",
      "5K Ultra-Retina Wallpaper",
      "Ultrawide Desktop Variant (21:9)",
      "Organized Desktop Organizer Icon Grid Template",
      "Step-by-step Setup Guide for macOS & Windows"
    ],
    "images": [
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
      "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 98,
    "status": "published",
    "createdAt": "2026-11-01T10:00:00.000Z",
    "downloadFileName": "sleepyshroom_sleepy_garden_desktop_bundle.zip",
    "downloadCount": 948,
    "recentDownloadTime": "4m ago",
    "category": "desktop",
    "productType": "wallpaper",
    "collectionId": "col-2"
  },
  {
    "id": "prod-desktop-2",
    "title": "Cozy Autumn Cottage Wallpaper",
    "slug": "cozy-autumn-cottage",
    "description": "Warm golden sunlight filters through amber oak leaves onto a cozy thatched mushroom roof, complete with a steaming cup of herbal tea and a favorite open book.",
    "price": 4.5,
    "compareAtPrice": 5.5,
    "theme": "Cozy Autumn",
    "collection": "Autumn Cottage",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "4K UHD (3840 x 2160)",
      "5K Retina (5120 x 2880)",
      "Ultrawide (3440 x 1440)"
    ],
    "fileFormat": "Lossless PNG + HEIC + Minimalist Wallpaper Variant",
    "fileSize": "42.1 MB",
    "whatsIncluded": [
      "Full Autumn Illustration 4K",
      "Minimalist Low-Detail Variant for Clean Desktops",
      "Ultrawide 21:9 ratio",
      "Mac & Windows instructions"
    ],
    "images": [
      "/src/assets/images/theme_cozy_autumn_1794020166366.jpg",
      "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
    ],
    "featured": true,
    "isNew": false,
    "popularity": 95,
    "status": "published",
    "createdAt": "2026-10-24T12:00:00.000Z",
    "downloadFileName": "sleepyshroom_autumn_cottage_desktop.zip",
    "downloadCount": 782,
    "recentDownloadTime": "18m ago",
    "category": "desktop",
    "productType": "wallpaper",
    "collectionId": "col-3"
  },
  {
    "id": "prod-desktop-3",
    "title": "Mushroom Dreams Slumber Desktop",
    "slug": "mushroom-dreams-slumber-desktop",
    "description": "The iconic sleepyshroom character dozing soundly beneath a lavender polka-dot cap, wrapped in a cozy purple knit scarf with fairy light sparkles all around.",
    "price": 5,
    "compareAtPrice": 6.5,
    "theme": "Mushroom Dreams",
    "collection": "Dreamy Night",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "4K UHD (3840 x 2160)",
      "5K Retina (5120 x 2880)",
      "Ultrawide (3440 x 1440)"
    ],
    "fileFormat": "High-res Lossless PNG files",
    "fileSize": "36.8 MB",
    "whatsIncluded": [
      "Main 4K Nighttime Slumber Wallpaper",
      "Soft Lavender Day Edition",
      "Ultrawide Dual Monitor Edition",
      "Desktop Folder Icons pack"
    ],
    "images": [
      "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 99,
    "status": "published",
    "createdAt": "2026-11-03T14:30:00.000Z",
    "downloadFileName": "sleepyshroom_slumber_desktop_pack.zip",
    "downloadCount": 1420,
    "recentDownloadTime": "6m ago",
    "category": "desktop",
    "productType": "wallpaper",
    "collectionId": "col-1"
  },
  {
    "id": "prod-desktop-4",
    "title": "Little Shroom Cottage Dusk Desktop",
    "slug": "little-shroom-cottage-dusk",
    "description": "Our signature mushroom cottage bathed in sweet twilight hues with a glowing lantern and blooming wildflower meadow path.",
    "price": 4,
    "theme": "Little Forest",
    "collection": "Enchanted Woodland",
    "deviceTypes": [
      "desktop"
    ],
    "resolutions": [
      "4K UHD (3840 x 2160)",
      "MacBook Retina"
    ],
    "fileFormat": "Lossless PNG",
    "fileSize": "29.5 MB",
    "whatsIncluded": [
      "4K Desktop Wallpaper",
      "Sunset Twilight Colorway",
      "Installation Guide"
    ],
    "images": [
      "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg"
    ],
    "featured": false,
    "isNew": false,
    "popularity": 88,
    "status": "published",
    "createdAt": "2026-10-15T09:00:00.000Z",
    "downloadFileName": "sleepyshroom_cottage_dusk_desktop.zip",
    "downloadCount": 563,
    "recentDownloadTime": "35m ago",
    "category": "desktop",
    "productType": "wallpaper",
    "collectionId": "col-4"
  },
  {
    "id": "prod-mobile-1",
    "title": "Midnight Firefly Forest Mobile & Tablet",
    "slug": "midnight-firefly-forest-mobile",
    "description": "A magical vertical phone and tablet wallpaper capturing glowing mushroom lanterns, sparkling stars, and a little fox slumbering warmly in a mossy nook.",
    "price": 3.5,
    "compareAtPrice": 4.5,
    "theme": "Little Forest",
    "collection": "Dreamy Night",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone 12–16 Pro Max (1290 x 2796)",
      "Android OLED (1440 x 3120)",
      "iPad Pro 11\" & 12.9\" (2048 x 2732)",
      "Universal Tablet"
    ],
    "fileFormat": "PNG + HEIC (Optimized for Apple & Android Lock Screens and Home Screens)",
    "fileSize": "24.2 MB",
    "whatsIncluded": [
      "Lock Screen Wallpaper (with space for clock & widgets)",
      "Home Screen Wallpaper (gentle blur / low contrast for clean icons)",
      "iPad / Tablet Portrait & Landscape versions",
      "Matching App Icon Grids"
    ],
    "images": [
      "/src/assets/images/theme_mobile_forest_1794020166376.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 97,
    "status": "published",
    "createdAt": "2026-11-04T16:00:00.000Z",
    "downloadFileName": "sleepyshroom_firefly_forest_mobile_tablet.zip",
    "downloadCount": 1890,
    "recentDownloadTime": "1m ago",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "collectionId": "col-1"
  },
  {
    "id": "prod-mobile-2",
    "title": "Sleepy Mushroom Slumber Phone Wallpaper",
    "slug": "sleepy-mushroom-slumber-phone",
    "description": "Keep the cutest sleepy mushroom companion in your pocket wherever you go. Perfectly composed so your time display and widgets sit above the cozy mushroom cap.",
    "price": 3.5,
    "compareAtPrice": 4,
    "theme": "Mushroom Dreams",
    "collection": "Dreamy Night",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone HD & Super Retina",
      "Android OLED",
      "iPad Pro"
    ],
    "fileFormat": "Lossless PNG + Apple HEIC",
    "fileSize": "21.0 MB",
    "whatsIncluded": [
      "Phone Lock Screen edition",
      "Phone Home Screen low-distraction edition",
      "Tablet Pro edition (2048 x 2732)",
      "Step-by-step lockscreen setup tips"
    ],
    "images": [
      "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg"
    ],
    "featured": true,
    "isNew": false,
    "popularity": 94,
    "status": "published",
    "createdAt": "2026-10-28T11:20:00.000Z",
    "downloadFileName": "sleepyshroom_slumber_phone_tablet.zip",
    "downloadCount": 1125,
    "recentDownloadTime": "12m ago",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "collectionId": "col-1"
  },
  {
    "id": "prod-mobile-3",
    "title": "Chamomile Meadow Snail Mobile Wallpaper",
    "slug": "chamomile-meadow-snail-mobile",
    "description": "A flower-crowned snail taking a peaceful afternoon nap amongst wild chamomile blooms and pastel lilac fungi. Calming, delicate, and gentle on the eyes.",
    "price": 3,
    "theme": "Sleepy Garden",
    "collection": "Pastel Garden",
    "deviceTypes": [
      "mobile"
    ],
    "resolutions": [
      "High-Res Phone OLED (1290 x 2796)"
    ],
    "fileFormat": "PNG format",
    "fileSize": "18.4 MB",
    "whatsIncluded": [
      "Phone Lock Screen (Clean)",
      "Phone Home Screen (Muted)",
      "Quick Wallpaper Guide"
    ],
    "images": [
      "/src/assets/images/theme_sleepy_garden_1794020165839.jpg"
    ],
    "featured": false,
    "isNew": true,
    "popularity": 91,
    "status": "published",
    "createdAt": "2026-11-02T13:45:00.000Z",
    "downloadFileName": "sleepyshroom_chamomile_snail_phone.zip",
    "downloadCount": 684,
    "recentDownloadTime": "22m ago",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "collectionId": "col-2"
  },
  {
    "id": "prod-mobile-4",
    "title": "Autumn Acorn Teatime Mobile & Tablet",
    "slug": "autumn-acorn-teatime-mobile",
    "description": "Warm cozy vibes on the go. Golden autumn leaves, steaming teacup, and little storybook mushroom hut adapted for all vertical screens.",
    "price": 3.5,
    "theme": "Cozy Autumn",
    "collection": "Autumn Cottage",
    "deviceTypes": [
      "mobile",
      "tablet"
    ],
    "resolutions": [
      "iPhone All Sizes",
      "Android All Sizes",
      "iPad / Android Tablet"
    ],
    "fileFormat": "PNG & HEIC formats",
    "fileSize": "23.8 MB",
    "whatsIncluded": [
      "Phone Lock Screen",
      "Phone Home Screen",
      "Tablet Edition",
      "Setup Instructions"
    ],
    "images": [
      "/src/assets/images/theme_cozy_autumn_1794020166366.jpg"
    ],
    "featured": false,
    "isNew": false,
    "popularity": 89,
    "status": "published",
    "createdAt": "2026-10-20T08:15:00.000Z",
    "downloadFileName": "sleepyshroom_autumn_mobile_tablet.zip",
    "downloadCount": 479,
    "recentDownloadTime": "48m ago",
    "category": "phone_tablet",
    "productType": "wallpaper",
    "collectionId": "col-3"
  },
  {
    "id": "prod-stat-notes-1",
    "title": "Cozy Mushroom Grid & Lined Digital Notes",
    "slug": "cozy-mushroom-digital-notes",
    "description": "Warm cream-paper digital notebooks designed for gentle study and creative sketching. Includes dotted, wide-ruled, Cornell, and blank botanical margins with five hyperlinked subject dividers.",
    "price": 4,
    "compareAtPrice": 5,
    "theme": "Mushroom Dreams",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "digital-notes",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "desktop"
    ],
    "resolutions": [
      "GoodNotes & Notability Hyperlinked PDF",
      "A4 & US Letter Printable",
      "6 Botanical Notebook Covers"
    ],
    "fileFormat": "Interactive Hyperlinked PDF + PNG Covers",
    "fileSize": "18.6 MB",
    "whatsIncluded": [
      "4 Paper Templates (Lined, Grid, Dotted, Cornell)",
      "5 Hyperlinked Terracotta Index Tabs",
      "6 Hand-drawn Mushroom & Chamomile Covers",
      "Quick Import Guide for iPad & Android Tablets"
    ],
    "images": [
      "/src/assets/images/stationery_notes_journal_1794967640146.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 96,
    "status": "published",
    "createdAt": "2026-11-10T09:00:00.000Z",
    "downloadFileName": "sleepyshroom_cozy_digital_notes.jpg",
    "downloadCount": 412,
    "recentDownloadTime": "6m ago"
  },
  {
    "id": "prod-stat-journal-1",
    "title": "Cottagecore Meadow Undated Digital Journal",
    "slug": "cottagecore-meadow-digital-journal",
    "description": "A soothing undated memory and gratitude journal adorned with woodland fungi and chamomile wildflowers. Crafted for morning pages, reading logs, and quiet evening reflections.",
    "price": 5.5,
    "compareAtPrice": 7,
    "theme": "Sleepy Garden",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "digital-journals",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "desktop"
    ],
    "resolutions": [
      "12 Hyperlinked Monthly Chapters",
      "Daily Prompt & Free-Write Pages",
      "GoodNotes / Noteshelf / Xodo"
    ],
    "fileFormat": "Hyperlinked Interactive PDF + Bonus Journaling Stickers",
    "fileSize": "26.4 MB",
    "whatsIncluded": [
      "Undated Year-Round Hyperlinked Journal",
      "Gratitude, Reading Log & Memory Spreads",
      "30 Matching Botanical Journal Stamps",
      "Paper-textured Cream & Oat Page Tones"
    ],
    "images": [
      "/src/assets/images/stationery_notes_journal_1794967640146.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 98,
    "status": "published",
    "createdAt": "2026-11-11T10:30:00.000Z",
    "downloadFileName": "sleepyshroom_cottagecore_digital_journal.jpg",
    "downloadCount": 528,
    "recentDownloadTime": "3m ago"
  },
  {
    "id": "prod-stat-calendar-1",
    "title": "Botanical Tea Monthly & Weekly Calendar Kit",
    "slug": "botanical-tea-calendar-schedule-kit",
    "description": "Clean monthly overviews, gentle weekly blocks, and hourly study schedules decorated with subtle dried foliage and terracotta accents. Includes both Sunday and Monday week starts.",
    "price": 4.5,
    "compareAtPrice": 5.5,
    "theme": "Cozy Autumn",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "calendars-schedules",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "desktop"
    ],
    "resolutions": [
      "Dated 2026 & Undated Editions",
      "Sunday & Monday Start Options",
      "Hourly & Block Weekly Layouts"
    ],
    "fileFormat": "Hyperlinked PDF (GoodNotes / Kilonotes / Printable)",
    "fileSize": "21.2 MB",
    "whatsIncluded": [
      "12 Monthly Calendar Spreads",
      "Weekly Overview & Daily Schedule Pages",
      "Semester & Assignment Overview Sheet",
      "Interactive Hyperlinked Date Navigation"
    ],
    "images": [
      "/src/assets/images/stationery_planner_calendar_1794967641000.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 94,
    "status": "published",
    "createdAt": "2026-11-12T11:15:00.000Z",
    "downloadFileName": "sleepyshroom_botanical_calendar_kit.jpg",
    "downloadCount": 389,
    "recentDownloadTime": "11m ago"
  },
  {
    "id": "prod-stat-todo-1",
    "title": "Gentle Morning Priorities & To-Do List Pad",
    "slug": "gentle-morning-to-do-list-pad",
    "description": "Minimalist daily priority lists, cozy brain-dump pads, and errand checklists designed to calm busy days without harsh visual clutter.",
    "price": 3,
    "theme": "Pastel Garden",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "to-do-lists",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "mobile"
    ],
    "resolutions": [
      "iPad / Tablet Portrait Templates",
      "Mobile Vertical Checklist Edition",
      "6 Soft Warm Paper Variants"
    ],
    "fileFormat": "Interactive PDF + PNG Templates",
    "fileSize": "11.4 MB",
    "whatsIncluded": [
      "Top-3 Priorities Daily Sheet",
      "Cozy Weekly Errand & Cleaning Checklist",
      "Mind-Clear Brain Dump Layout",
      "Printable US Letter & A5 Exports"
    ],
    "images": [
      "/src/assets/images/stationery_planner_calendar_1794967641000.jpg"
    ],
    "featured": false,
    "isNew": true,
    "popularity": 91,
    "status": "published",
    "createdAt": "2026-11-13T08:45:00.000Z",
    "downloadFileName": "sleepyshroom_gentle_todo_pad.jpg",
    "downloadCount": 304,
    "recentDownloadTime": "19m ago"
  },
  {
    "id": "prod-stat-tracker-1",
    "title": "Woodland Calm Habit & Mood Tracker Spreads",
    "slug": "woodland-calm-habit-mood-tracker",
    "description": "Visualize your gentle routines with pastel mood pixel grids, sleep hours, hydration droplets, and self-care check-ins illustrated with oak leaves and tiny fungi.",
    "price": 3.5,
    "compareAtPrice": 4.5,
    "theme": "Little Forest",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "habit-mood-trackers",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "desktop"
    ],
    "resolutions": [
      "12 Monthly Mood Pixel Grids",
      "Weekly Habit & Routine Circles",
      "Sleep, Water & Gratitude Check-ins"
    ],
    "fileFormat": "Hyperlinked PDF + Printable A4/Letter",
    "fileSize": "15.8 MB",
    "whatsIncluded": [
      "Monthly Mood & Emotion Color Key Spreads",
      "Habit Streak & Routine Trackers",
      "End-of-Month Gentle Reflection Page",
      "Compatible with Apple Pencil & Stylus Apps"
    ],
    "images": [
      "/src/assets/images/stationery_trackers_budget_1794967641815.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 93,
    "status": "published",
    "createdAt": "2026-11-14T13:20:00.000Z",
    "downloadFileName": "sleepyshroom_habit_mood_tracker.jpg",
    "downloadCount": 446,
    "recentDownloadTime": "8m ago"
  },
  {
    "id": "prod-stat-stickers-1",
    "title": "Sleepy Shroom & Cottagecore Digital Sticker Book",
    "slug": "sleepy-shroom-digital-sticker-book",
    "description": "Over 85 hand-drawn pre-cropped digital stickers featuring sleepy red mushrooms, steaming chamomile teacups, garden snails, vintage lanterns, berries, and satin ribbons.",
    "price": 4,
    "compareAtPrice": 5,
    "theme": "Cottagecore",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "digital-stickers",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "mobile",
      "desktop"
    ],
    "resolutions": [
      "85+ Transparent 300 DPI PNGs",
      "Ready-to-Use GoodNotes Sticker Book",
      "Crisp White Die-Cut Borders"
    ],
    "fileFormat": "GoodNotes Sticker Book + Individual PNGs",
    "fileSize": "32.0 MB",
    "whatsIncluded": [
      "GoodNotes Pre-Cropped Sticker Book File",
      "85+ Individual Transparent PNG Stickers",
      "Hand-drawn Washi Tapes, Bows & Labels",
      "Personal Planner & Journal License"
    ],
    "images": [
      "/src/assets/images/stationery_digital_stickers_1794967641996.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 99,
    "status": "published",
    "createdAt": "2026-11-15T15:00:00.000Z",
    "downloadFileName": "sleepyshroom_cottagecore_digital_stickers.jpg",
    "downloadCount": 718,
    "recentDownloadTime": "2m ago"
  },
  {
    "id": "prod-stat-budget-1",
    "title": "Warm Pantry Monthly Budget & Savings Planner",
    "slug": "warm-pantry-budget-savings-planner",
    "description": "Approach finances calmly with pastel income overviews, monthly expense logs, bill payment trackers, and illustrated sinking-fund savings jars.",
    "price": 4.5,
    "compareAtPrice": 6,
    "theme": "Cozy Autumn",
    "collection": "Digital Stationery",
    "collectionId": "col-digital-stationery",
    "category": "budget-planners",
    "productType": "stationery",
    "deviceTypes": [
      "tablet",
      "desktop"
    ],
    "resolutions": [
      "12 Hyperlinked Monthly Budget Tabs",
      "Expense & Subscription Trackers",
      "Savings Jars & No-Spend Challenges"
    ],
    "fileFormat": "Hyperlinked PDF + Printable Workbook",
    "fileSize": "19.5 MB",
    "whatsIncluded": [
      "Monthly Cash Flow & Category Budget Sheets",
      "Recurring Bills & Subscription Tracker",
      "Illustrated Sinking Fund Savings Jars",
      "Annual Financial Reflection Dashboard"
    ],
    "images": [
      "/src/assets/images/stationery_trackers_budget_1794967641815.jpg"
    ],
    "featured": true,
    "isNew": true,
    "popularity": 95,
    "status": "published",
    "createdAt": "2026-11-16T09:10:00.000Z",
    "downloadFileName": "sleepyshroom_warm_pantry_budget_planner.jpg",
    "downloadCount": 367,
    "recentDownloadTime": "9m ago"
  }
];

export const initialCollections: Collection[] = [
  {
    "id": "col-ghost",
    "name": "Little Ghost Whispers",
    "slug": "ghost",
    "description": "Gentle baby ghosts wandering through glowing moss, smiling jack-o-lanterns, and peaceful pumpkin patches.",
    "coverImage": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "bannerImage": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "featured": true,
    "isNew": true,
    "status": "published",
    "order": 1,
    "theme": "Little Ghost",
    "productCount": 4
  },
  {
    "id": "col-cottagecore",
    "name": "Cottagecore Haven",
    "slug": "cottagecore",
    "description": "Rustic mushroom stone cottages, wildflower meadows, wooden garden bridges, and gentle tea tables in the woods.",
    "coverImage": "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg",
    "bannerImage": "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg",
    "featured": true,
    "isNew": true,
    "status": "published",
    "order": 2,
    "theme": "Cottagecore",
    "productCount": 4
  },
  {
    "id": "col-strawberry",
    "name": "Strawberry Patch Dreams",
    "slug": "strawberry",
    "description": "Ripe sun-warmed strawberries, delicate white blossoms, pastel pink hues, and sleepy bumblebees taking afternoon naps.",
    "coverImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "bannerImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "featured": true,
    "isNew": true,
    "status": "published",
    "order": 3,
    "theme": "Strawberry",
    "productCount": 4
  },
  {
    "id": "col-cloudy-day",
    "name": "Cloudy Day Comfort",
    "slug": "cloudy-day",
    "description": "Soft drizzly rain taps against the cottage window while warm cinnamon tea steams beside cozy reading corners.",
    "coverImage": "/src/assets/images/theme_mobile_forest_1794020166376.jpg",
    "bannerImage": "/src/assets/images/theme_mobile_forest_1794020166376.jpg",
    "featured": true,
    "isNew": false,
    "status": "published",
    "order": 4,
    "theme": "Cloudy Day",
    "productCount": 4
  },
  {
    "id": "col-dreamy-night",
    "name": "Dreamy Night",
    "slug": "dreamy-night",
    "description": "Starry twilight skies, glowing fungi lanterns, and quiet dreams for restful evenings.",
    "coverImage": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "bannerImage": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "featured": true,
    "isNew": false,
    "status": "published",
    "order": 5,
    "theme": "Mushroom Dreams",
    "productCount": 3
  },
  {
    "id": "col-pastel-garden",
    "name": "Pastel Garden",
    "slug": "pastel-garden",
    "description": "Soft lavender petals, chamomile blooms, and gentle sleepy garden snails.",
    "coverImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "bannerImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "featured": true,
    "isNew": false,
    "status": "published",
    "order": 6,
    "theme": "Sleepy Garden",
    "productCount": 2
  },
  {
    "id": "col-autumn-cottage",
    "name": "Autumn Cottage",
    "slug": "autumn-cottage",
    "description": "Warm golden sunlight, fallen oak leaves, steaming acorn tea, and cozy cabins.",
    "coverImage": "/src/assets/images/theme_cozy_autumn_1794020166366.jpg",
    "bannerImage": "/src/assets/images/theme_cozy_autumn_1794020166366.jpg",
    "featured": true,
    "isNew": false,
    "status": "published",
    "order": 7,
    "theme": "Cozy Autumn",
    "productCount": 2
  },
  {
    "id": "col-enchanted-woodland",
    "name": "Enchanted Woodland",
    "slug": "enchanted-woodland",
    "description": "Little mushroom abodes nestled in misty forests and tranquil woodland glens.",
    "coverImage": "/src/assets/images/theme_mobile_forest_1794020166376.jpg",
    "bannerImage": "/src/assets/images/theme_mobile_forest_1794020166376.jpg",
    "featured": true,
    "isNew": false,
    "status": "published",
    "order": 8,
    "theme": "Little Forest",
    "productCount": 1
  },
  {
    "id": "col-freebies",
    "name": "Free Wallpapers",
    "slug": "free-wallpapers",
    "description": "Complimentary hand-drawn wallpapers to bring a little cozy comfort to your screens without spending a dime.",
    "coverImage": "/src/assets/images/free_desktop_nap_1794024679756.jpg",
    "bannerImage": "/src/assets/images/free_desktop_nap_1794024679756.jpg",
    "featured": false,
    "isNew": false,
    "status": "published",
    "order": 9,
    "theme": "Freebies",
    "productCount": 2
  },
  {
    "id": "col-digital-stationery",
    "name": "Digital Stationery",
    "slug": "digital-stationery",
    "description": "Cozy digital notebooks, hyperlinked journals, gentle planners, and hand-drawn stickers crafted to make every study session, plan, and quiet reflection feel warm and intentional.",
    "coverImage": "/src/assets/images/stationery_notes_journal_1794967640146.jpg",
    "bannerImage": "/src/assets/images/stationery_notes_journal_1794967640146.jpg",
    "featured": true,
    "isNew": true,
    "status": "published",
    "order": 10,
    "theme": "Digital Stationery",
    "collectionType": "stationery",
    "productCount": 7
  }
];

export const initialBundles: ThemeBundle[] = [
  {
    "id": "bundle-ghost",
    "title": "The Complete Little Ghost Collection Set",
    "slug": "complete-little-ghost-set",
    "collectionId": "col-ghost",
    "collectionSlug": "ghost",
    "collectionName": "Little Ghost Whispers",
    "description": "The all-in-one cozy ghost sanctuary. Includes 6K Ultrawide Desktop Wallpapers, Phone & Tablet Lock Screens, and 48 Matching Desktop & Mobile App Icons.",
    "previewImage": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "originalPrice": 13.5,
    "bundlePrice": 7.99,
    "savingsAmount": 5.51,
    "savingsPercent": 41,
    "productIds": [
      "prod-ghost-desktop",
      "prod-ghost-mobile",
      "prod-ghost-icons"
    ],
    "includedItems": [
      "Ghost Lantern Stroll 6K Desktop & Laptop Wallpapers (16:9, 16:10, 21:9)",
      "Baby Ghost Pumpkin Patch Phone & Tablet Lock & Home Screens",
      "48-piece Hand-illustrated Ghost & Pumpkin App Icons + Widget Art",
      "Lossless 300 DPI PNG & Uncompressed ZIP Archives",
      "Personal & Aesthetic Device Setup License"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  },
  {
    "id": "bundle-cottagecore",
    "title": "The Complete Cottagecore Haven Set",
    "slug": "complete-cottagecore-haven-set",
    "collectionId": "col-cottagecore",
    "collectionSlug": "cottagecore",
    "collectionName": "Cottagecore Haven",
    "description": "Full screen sanctuary for your digital life. Includes 6K Desktop scenes, Phone & iPad calibrated wallpapers, and 56 Wooden Cottage App Icons.",
    "previewImage": "/src/assets/images/hero_mushroom_cottage_1794020164209.jpg",
    "originalPrice": 14,
    "bundlePrice": 8.5,
    "savingsAmount": 5.5,
    "savingsPercent": 39,
    "productIds": [
      "prod-cottage-desktop",
      "prod-cottage-mobile",
      "prod-cottage-icons"
    ],
    "includedItems": [
      "Mushroom Cottage Morning Mist 6K Ultrawide Desktop Wallpaper",
      "Forest Tea Party Phone & iPad Retina Lock Screen Wallpapers",
      "56 Handcrafted Wooden & Floral App Icons (iOS & Android compatible)",
      "Matching Mac & Windows Folder Customization Icons",
      "Personal Lifetime Display License"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  },
  {
    "id": "bundle-strawberry",
    "title": "The Complete Strawberry Patch Dreams Set",
    "slug": "complete-strawberry-patch-dreams-set",
    "collectionId": "col-strawberry",
    "collectionSlug": "strawberry",
    "collectionName": "Strawberry Patch Dreams",
    "description": "Sweet berry bliss across all devices. Includes 6K Desktop editions, Phone & Tablet lock screens, and 48 Strawberry Milk custom app icons.",
    "previewImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "originalPrice": 13,
    "bundlePrice": 7.99,
    "savingsAmount": 5.01,
    "savingsPercent": 39,
    "productIds": [
      "prod-straw-desktop",
      "prod-straw-mobile",
      "prod-straw-icons"
    ],
    "includedItems": [
      "Wild Strawberry Meadow Sunrise 6K Desktop Wallpaper",
      "Sweet Berry Field Mice Phone & Tablet Wallpaper Duo",
      "48-piece Pastel Strawberry Milk App Icons & Widget Accents",
      "Lossless 300 DPI Original Master Files",
      "Lifetime Re-download Access"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  },
  {
    "id": "bundle-cloudy-day",
    "title": "The Complete Cloudy Day Comfort Set",
    "slug": "complete-cloudy-day-comfort-set",
    "collectionId": "col-cloudy-day",
    "collectionSlug": "cloudy-day",
    "collectionName": "Cloudy Day Comfort",
    "description": "The ultimate rainy day haven. Includes 6K Desktop window raindrops, soothing phone & tablet lock screens, and 48 Cozy Raindrop App Icons.",
    "previewImage": "/src/assets/images/theme_mobile_forest_1794020166376.jpg",
    "originalPrice": 13.5,
    "bundlePrice": 7.99,
    "savingsAmount": 5.51,
    "savingsPercent": 41,
    "productIds": [
      "prod-cloudy-desktop",
      "prod-cloudy-mobile",
      "prod-cloudy-icons"
    ],
    "includedItems": [
      "Rainy Afternoon Window 6K Desktop & Laptop Wallpaper",
      "Drizzly Morning Chamomile Phone & iPad Lock Screen",
      "48 Raindrop, Cloud & Hot Cocoa App Icons",
      "Lossless 300 DPI PNG & ZIP Archives",
      "Personal Use License"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  },
  {
    "id": "bundle-dreamy-night",
    "title": "The Complete Dreamy Night Set",
    "slug": "complete-dreamy-night-set",
    "collectionId": "col-dreamy-night",
    "collectionSlug": "dreamy-night",
    "collectionName": "Dreamy Night",
    "description": "Starry twilight forest wallpapers for desktop, phone, and tablet paired with glowing fungi app icons.",
    "previewImage": "/src/assets/images/theme_mushroom_dreams_1794020165115.jpg",
    "originalPrice": 12,
    "bundlePrice": 7.5,
    "savingsAmount": 4.5,
    "savingsPercent": 38,
    "productIds": [
      "prod-1",
      "prod-2",
      "prod-3"
    ],
    "includedItems": [
      "Dreamy Night Mushroom Cap 6K Desktop Wallpaper",
      "Starry Spore Sleep Phone & Tablet Wallpaper",
      "Glowing Night Fungi Desktop & Mobile Icons",
      "Personal Lifetime Display License"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  },
  {
    "id": "bundle-pastel-garden",
    "title": "The Complete Pastel Garden Set",
    "slug": "complete-pastel-garden-set",
    "collectionId": "col-pastel-garden",
    "collectionSlug": "pastel-garden",
    "collectionName": "Pastel Garden",
    "description": "Calming chamomile meadows, sleepy snails, and lavender field art across all screens with matching icons.",
    "previewImage": "/src/assets/images/theme_sleepy_garden_1794020165839.jpg",
    "originalPrice": 12.5,
    "bundlePrice": 7.5,
    "savingsAmount": 5,
    "savingsPercent": 40,
    "productIds": [
      "prod-4",
      "prod-5"
    ],
    "includedItems": [
      "Sleepy Snail Chamomile 6K Desktop Wallpaper",
      "Lavender Slumber Phone & iPad Wallpaper",
      "Garden Botanicals Aesthetic App Icons Pack",
      "Lossless 300 DPI PNG Files"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  },
  {
    "id": "bundle-autumn-cottage",
    "title": "The Complete Autumn Cottage Set",
    "slug": "complete-autumn-cottage-set",
    "collectionId": "col-autumn-cottage",
    "collectionSlug": "autumn-cottage",
    "collectionName": "Autumn Cottage",
    "description": "Warm golden leaves, steaming acorn teatime, and cozy cabins across all your devices.",
    "previewImage": "/src/assets/images/theme_cozy_autumn_1794020166366.jpg",
    "originalPrice": 12,
    "bundlePrice": 7.5,
    "savingsAmount": 4.5,
    "savingsPercent": 38,
    "productIds": [
      "prod-6",
      "prod-7"
    ],
    "includedItems": [
      "Autumn Oak Leaves 6K Desktop Wallpaper",
      "Acorn Teatime Phone & Tablet Wallpaper",
      "Golden Forest Custom Icon Pack",
      "Personal Use License"
    ],
    "status": "published",
    "featured": true,
    "createdAt": "2026-11-01T10:00:00.000Z"
  }
];

export const initialDiscountCodes: DiscountCode[] = [
  {
    "code": "COZY10",
    "type": "percentage",
    "value": 10,
    "minSpend": 0,
    "active": true,
    "singleUse": true
  },
  {
    "code": "SHROOMFAM",
    "type": "percentage",
    "value": 20,
    "minSpend": 10,
    "active": true,
    "singleUse": true
  },
  {
    "code": "SWEETDREAMS",
    "type": "fixed",
    "value": 2,
    "minSpend": 8,
    "active": true,
    "singleUse": true
  }
];

export const initialExtraShopProducts: Product[] = [
  {
    id: 'prod-digital-illustration-1',
    title: 'Clover Meadow Sketchbook Digital Print',
    slug: 'clover-meadow-digital-illustration',
    description:
      'High-resolution original Cheumeitzii character illustration set in a sunlit clover meadow. Delivered as a 300 DPI lossless art print file ideal for digital display frames and personal collecting.',
    price: 6.5,
    compareAtPrice: 8.0,
    theme: 'Dreamy Pastels',
    collection: 'Digital Illustrations',
    category: 'digital-illustration',
    productType: 'digital-illustration',
    deviceTypes: ['desktop', 'tablet'],
    resolutions: ['3600 x 4800 px (300 DPI Master)', '12 x 16 in Art Print Ratio'],
    fileFormat: 'Lossless 300 DPI PNG + CMYK Print PDF',
    fileSize: '28.5 MB',
    whatsIncluded: [
      'Full 300 DPI Signed Character Illustration',
      'Clean Borderless Display Edition',
      'Personal Use Certificate',
    ],
    images: ['/src/assets/images/portfolio_character_meadow_1796613191770.jpg'],
    featured: true,
    isNew: true,
    popularity: 93,
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    downloadFileName: 'cheumeitzii_clover_meadow_illustration.zip',
    downloadCount: 64,
    recentDownloadTime: '4m ago',
  },
  {
    id: 'prod-printable-art-1',
    title: 'Cozy Desk Window Printable Art Sheet',
    slug: 'cozy-desk-window-printable-art',
    description:
      'Warm cottagecore studio window illustration formatted specifically for home printing (A4, A5, and 8x10 inches) for journaling boards, desk frames, and study nooks.',
    price: 5.5,
    compareAtPrice: 7.0,
    theme: 'Cozy Desk',
    collection: 'Printable Art',
    category: 'printable-art',
    productType: 'printable-art',
    deviceTypes: ['desktop', 'tablet'],
    resolutions: ['A4 (2480 x 3508 px · 300 DPI)', '8 x 10 in (2400 x 3000 px)', 'A5 Mini Print'],
    fileFormat: 'Print-ready 300 DPI PDF & PNG Pack',
    fileSize: '31.2 MB',
    whatsIncluded: [
      'A4 & A5 Print-Ready PDF Sheets',
      '8 x 10 in Framed Art PNG',
      'Personal Home Printing Guide',
    ],
    images: ['/src/assets/images/cheumeitzii_hero_studio_1796613191897.jpg'],
    featured: true,
    isNew: true,
    popularity: 90,
    status: 'published',
    createdAt: '2026-12-02T10:00:00.000Z',
    downloadFileName: 'cheumeitzii_cozy_studio_printable_art.zip',
    downloadCount: 49,
    recentDownloadTime: '9m ago',
  },
];

// Merge extra shop categories safely without disturbing existing Sleepyshroom items
initialProducts.push(...initialExtraShopProducts);

export const initialArtworks: PortfolioArtwork[] = [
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

export const initialCommissionSettings: CommissionSettings = {
  availabilityStatus: 'open',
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

export const initialCommissionPackages: CommissionPackage[] = [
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

export const initialCommissionQueue: CommissionQueueEntry[] = [
  {
    id: 'comm-req-101',
    ticketNumber: 'CHM-101',
    packageId: 'comm-custom-illustration',
    packageTitle: 'Custom Icon Illustration',
    clientLabel: '@mi***_draws',
    stage: 'coloring',
    progressPercent: 75,
    artistNotes: 'Final shading & petal highlights underway.',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
  {
    id: 'comm-req-102',
    ticketNumber: 'CHM-102',
    packageId: 'comm-chibi-ych',
    packageTitle: 'Chibi Icon YCH',
    clientLabel: '@so***_cafe',
    stage: 'sketching',
    progressPercent: 45,
    artistNotes: 'Rough sketch approved—starting clean lineart.',
    updatedAt: '2026-12-06T12:15:00.000Z',
  },
  {
    id: 'comm-req-103',
    ticketNumber: 'CHM-103',
    packageId: 'comm-roblox-gfx',
    packageTitle: 'Glossy Roblox GFX',
    clientLabel: '@ha***_rbx',
    stage: 'completed',
    progressPercent: 100,
    artistNotes: 'Delivered via email!',
    updatedAt: '2026-12-03T16:45:00.000Z',
  },
];

export const initialAnnouncements: SiteAnnouncement[] = [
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

export const initialDigitalShopTerms: LegalPageContent = {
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

export const initialCommissionTerms: LegalPageContent = {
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
