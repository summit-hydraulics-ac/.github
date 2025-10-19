import { chromium } from 'playwright';

/**
 * API Inspector Tool
 *
 * This script helps you identify the API calls made by the page
 * Use this to understand what data is available via API before scraping
 */

const TARGET_URL = 'https://www.enerpac.com/en-us/cylinders/USCylindersGeneralPurpose';

async function inspectAPICalls() {
  console.log('Starting API Inspector...');
  console.log(`Target: ${TARGET_URL}\n`);

  const browser = await chromium.launch({
    headless: false,
    slowMo: 100
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  const apiCalls = [];

  // Intercept all requests
  page.on('request', request => {
    const url = request.url();
    const resourceType = request.resourceType();

    if (resourceType === 'xhr' || resourceType === 'fetch') {
      console.log(`\n📤 REQUEST [${request.method()}]: ${url}`);
      apiCalls.push({
        type: 'request',
        method: request.method(),
        url: url,
        resourceType: resourceType,
        headers: request.headers()
      });
    }
  });

  // Intercept all responses
  page.on('response', async response => {
    const url = response.url();
    const request = response.request();
    const resourceType = request.resourceType();

    if (resourceType === 'xhr' || resourceType === 'fetch') {
      console.log(`\n📥 RESPONSE [${response.status()}]: ${url}`);

      try {
        const contentType = response.headers()['content-type'] || '';

        if (contentType.includes('application/json')) {
          const data = await response.json();
          console.log('   Content-Type: application/json');
          console.log('   Data preview:', JSON.stringify(data).substring(0, 200) + '...');

          // Check if it contains product-related data
          const dataStr = JSON.stringify(data).toLowerCase();
          const hasProductData =
            dataStr.includes('sku') ||
            dataStr.includes('price') ||
            dataStr.includes('product') ||
            dataStr.includes('item');

          if (hasProductData) {
            console.log('   ⭐ LIKELY CONTAINS PRODUCT DATA');
          }

          apiCalls.push({
            type: 'response',
            url: url,
            status: response.status(),
            contentType: contentType,
            hasProductData: hasProductData,
            data: data
          });
        }
      } catch (error) {
        console.log('   Error parsing response:', error.message);
      }
    }
  });

  console.log('\nNavigating to page...');
  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });

  console.log('\nPage loaded. Scrolling to trigger lazy loading...\n');

  // Scroll a few times to trigger API calls
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2000);
    console.log(`Scroll ${i + 1} complete`);
  }

  // Wait for any final requests
  await page.waitForTimeout(3000);

  console.log('\n\n=== SUMMARY ===');
  console.log(`Total API calls captured: ${apiCalls.length}`);

  const productAPIs = apiCalls.filter(call =>
    call.type === 'response' && call.hasProductData
  );

  console.log(`APIs with product data: ${productAPIs.length}`);

  if (productAPIs.length > 0) {
    console.log('\n=== PRODUCT-RELATED APIs ===');
    productAPIs.forEach((api, index) => {
      console.log(`\n${index + 1}. ${api.url}`);
      console.log(`   Status: ${api.status}`);
      console.log(`   Data: ${JSON.stringify(api.data).substring(0, 300)}...`);
    });
  }

  console.log('\n\nPress Ctrl+C to exit (browser will remain open for inspection)');

  // Keep browser open for manual inspection
  // await browser.close(); // Uncomment to auto-close
}

inspectAPICalls().catch(console.error);
