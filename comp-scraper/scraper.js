import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

// Configuration
const CONFIG = {
  url: 'https://www.enerpac.com/en-us/cylinders/USCylindersGeneralPurpose',
  headless: process.argv.includes('--headless'),
  scrollPause: 2000, // milliseconds to wait between scrolls
  maxScrolls: 50, // maximum number of scroll attempts
  outputDir: './output',
  outputFile: 'enerpac_products.json'
};

// Store API responses
const apiResponses = [];

/**
 * Scroll to the bottom of the page to trigger lazy loading
 */
async function autoScroll(page) {
  let previousHeight = 0;
  let scrollCount = 0;

  console.log('Starting auto-scroll to load all products...');

  while (scrollCount < CONFIG.maxScrolls) {
    // Get current scroll height
    const currentHeight = await page.evaluate(() => document.body.scrollHeight);

    // Break if no new content loaded
    if (currentHeight === previousHeight) {
      console.log('No new content detected. Stopping scroll.');
      break;
    }

    // Scroll to bottom
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    // Wait for new content to load
    await page.waitForTimeout(CONFIG.scrollPause);

    previousHeight = currentHeight;
    scrollCount++;

    console.log(`Scroll ${scrollCount}: Height ${currentHeight}px`);
  }

  console.log(`Completed scrolling after ${scrollCount} attempts`);
}

/**
 * Extract product data from the page
 */
async function extractProducts(page) {
  console.log('Extracting product data from page...');

  const products = await page.evaluate(() => {
    const productElements = [];

    // Try multiple common selectors for product cards
    const selectors = [
      '.product-item',
      '.product-card',
      '[data-product]',
      '.product',
      '.item',
      'article',
      '[class*="product"]'
    ];

    let foundElements = null;

    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        foundElements = elements;
        console.log(`Found ${elements.length} products using selector: ${selector}`);
        break;
      }
    }

    if (!foundElements || foundElements.length === 0) {
      console.log('No products found with common selectors');
      return [];
    }

    foundElements.forEach((element, index) => {
      try {
        // Extract various product information
        const product = {
          index: index + 1,
          title: null,
          sku: null,
          price: null,
          image: null,
          description: null,
          url: null,
          rawData: {}
        };

        // Try to find title
        const titleSelectors = ['h2', 'h3', '.title', '.product-name', '[class*="title"]', '[class*="name"]'];
        for (const sel of titleSelectors) {
          const titleEl = element.querySelector(sel);
          if (titleEl && titleEl.textContent.trim()) {
            product.title = titleEl.textContent.trim();
            break;
          }
        }

        // Try to find SKU
        const skuSelectors = ['.sku', '[data-sku]', '.product-id', '[class*="sku"]'];
        for (const sel of skuSelectors) {
          const skuEl = element.querySelector(sel);
          if (skuEl) {
            const skuText = skuEl.textContent.trim() || skuEl.getAttribute('data-sku');
            if (skuText) {
              product.sku = skuText;
              break;
            }
          }
        }

        // Try to find price
        const priceSelectors = ['.price', '.product-price', '[class*="price"]', '[data-price]'];
        for (const sel of priceSelectors) {
          const priceEl = element.querySelector(sel);
          if (priceEl) {
            const priceText = priceEl.textContent.trim() || priceEl.getAttribute('data-price');
            if (priceText) {
              product.price = priceText;
              break;
            }
          }
        }

        // Try to find image
        const img = element.querySelector('img');
        if (img) {
          product.image = img.src || img.getAttribute('data-src');
        }

        // Try to find description
        const descSelectors = ['.description', '.product-description', 'p', '[class*="description"]'];
        for (const sel of descSelectors) {
          const descEl = element.querySelector(sel);
          if (descEl && descEl.textContent.trim()) {
            product.description = descEl.textContent.trim();
            break;
          }
        }

        // Try to find product URL
        const link = element.querySelector('a');
        if (link && link.href) {
          product.url = link.href;
        }

        // Store any data attributes
        for (const attr of element.attributes) {
          if (attr.name.startsWith('data-')) {
            product.rawData[attr.name] = attr.value;
          }
        }

        productElements.push(product);
      } catch (error) {
        console.error(`Error extracting product ${index}:`, error.message);
      }
    });

    return productElements;
  });

  console.log(`Extracted ${products.length} products`);
  return products;
}

/**
 * Main scraper function
 */
async function scrapeEnerpac() {
  console.log('Starting Enerpac scraper...');
  console.log(`Target URL: ${CONFIG.url}`);
  console.log(`Headless mode: ${CONFIG.headless}`);

  const browser = await chromium.launch({
    headless: CONFIG.headless,
    slowMo: 100 // slow down by 100ms for better stability
  });

  try {
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1920, height: 1080 }
    });

    const page = await context.newPage();

    // Intercept API calls that contain SKU and price data
    page.on('response', async (response) => {
      const url = response.url();

      // Capture API responses that might contain product data
      if (
        url.includes('/api/') ||
        url.includes('/product') ||
        url.includes('price') ||
        url.includes('sku') ||
        response.request().resourceType() === 'xhr' ||
        response.request().resourceType() === 'fetch'
      ) {
        try {
          const contentType = response.headers()['content-type'] || '';
          if (contentType.includes('application/json')) {
            const data = await response.json();
            apiResponses.push({
              url: url,
              status: response.status(),
              data: data
            });
            console.log(`Captured API response: ${url}`);
          }
        } catch (error) {
          // Not JSON or failed to parse, skip
        }
      }
    });

    // Navigate to the page
    console.log('Navigating to page...');
    await page.goto(CONFIG.url, {
      waitUntil: 'networkidle',
      timeout: 60000
    });

    console.log('Page loaded successfully');

    // Wait a bit for initial content
    await page.waitForTimeout(3000);

    // Scroll to load all products
    await autoScroll(page);

    // Wait for any final API calls
    await page.waitForTimeout(2000);

    // Extract products from the DOM
    const products = await extractProducts(page);

    // Combine DOM data with API data if available
    const enrichedProducts = products.map(product => ({
      ...product,
      apiData: apiResponses.find(api =>
        JSON.stringify(api.data).includes(product.sku) ||
        JSON.stringify(api.data).includes(product.title)
      )?.data || null
    }));

    // Create output directory
    if (!fs.existsSync(CONFIG.outputDir)) {
      fs.mkdirSync(CONFIG.outputDir, { recursive: true });
    }

    // Save results
    const outputPath = path.join(CONFIG.outputDir, CONFIG.outputFile);
    const results = {
      scrapedAt: new Date().toISOString(),
      url: CONFIG.url,
      totalProducts: enrichedProducts.length,
      totalApiCalls: apiResponses.length,
      products: enrichedProducts,
      apiResponses: apiResponses
    };

    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

    console.log('\n=== Scraping Complete ===');
    console.log(`Total products found: ${enrichedProducts.length}`);
    console.log(`API calls captured: ${apiResponses.length}`);
    console.log(`Results saved to: ${outputPath}`);

    // Print sample of first product
    if (enrichedProducts.length > 0) {
      console.log('\nSample product:');
      console.log(JSON.stringify(enrichedProducts[0], null, 2));
    }

  } catch (error) {
    console.error('Error during scraping:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run the scraper
scrapeEnerpac().catch(console.error);
