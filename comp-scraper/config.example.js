/**
 * Example configuration file
 * Copy this to config.js and customize as needed
 */

export const config = {
  // Target URL to scrape
  url: 'https://www.enerpac.com/en-us/cylinders/USCylindersGeneralPurpose',

  // Browser settings
  browser: {
    headless: true, // Set to false to see browser UI
    slowMo: 100, // Slow down operations by ms
    viewport: {
      width: 1920,
      height: 1080
    },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },

  // Scrolling behavior
  scroll: {
    pause: 2000, // Milliseconds to wait between scrolls
    maxAttempts: 50, // Maximum number of scroll attempts
    waitForNetworkIdle: true // Wait for network to be idle after scroll
  },

  // Output settings
  output: {
    dir: './output',
    filename: 'enerpac_products.json',
    includeApiResponses: true,
    prettyPrint: true
  },

  // Custom selectors for product elements
  selectors: {
    productCard: [
      '.product-item',
      '.product-card',
      '[data-product]',
      '.product',
      '.item',
      'article'
    ],
    title: [
      'h2',
      'h3',
      '.title',
      '.product-name',
      '[class*="title"]'
    ],
    sku: [
      '.sku',
      '[data-sku]',
      '.product-id',
      '[class*="sku"]'
    ],
    price: [
      '.price',
      '.product-price',
      '[class*="price"]',
      '[data-price]'
    ],
    description: [
      '.description',
      '.product-description',
      'p',
      '[class*="description"]'
    ]
  },

  // API interception patterns
  apiPatterns: [
    '/api/',
    '/product',
    '/price',
    '/sku',
    '/catalog'
  ]
};
