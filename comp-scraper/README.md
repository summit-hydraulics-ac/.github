# Enerpac Competitor Scraper

A web scraper built with Playwright to extract product data and pricing from Enerpac product category pages with infinite scroll support.

## Features

- **Infinite Scroll Handling**: Automatically scrolls through the page to load all products
- **API Interception**: Captures background API calls that contain SKU and price data
- **Comprehensive Data Extraction**: Extracts product titles, SKUs, prices, images, descriptions, and URLs
- **Flexible Selectors**: Uses multiple selector strategies to find products on the page
- **JSON Output**: Saves all data in a structured JSON format
- **Headless & Visual Modes**: Run with or without browser UI

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn

## Installation

1. Navigate to the project directory:
```bash
cd comp-scraper
```

2. Install dependencies:
```bash
npm install
```

3. Install Playwright browsers:
```bash
npm run install:browsers
```

## Usage

### Basic Usage (with browser UI visible)
```bash
npm run scrape
```

### Headless Mode (no browser UI)
```bash
npm run scrape:headless
```

### Direct execution
```bash
node scraper.js
node scraper.js --headless
```

## Output

The scraper creates an `output` directory with a JSON file containing:

- **Metadata**: Scrape timestamp, URL, total counts
- **Products Array**: All extracted product data
- **API Responses**: Captured background API calls

### Sample Output Structure

```json
{
  "scrapedAt": "2024-01-15T10:30:00.000Z",
  "url": "https://www.enerpac.com/en-us/cylinders/USCylindersGeneralPurpose",
  "totalProducts": 45,
  "totalApiCalls": 12,
  "products": [
    {
      "index": 1,
      "title": "Product Name",
      "sku": "SKU123",
      "price": "$599.00",
      "image": "https://example.com/image.jpg",
      "description": "Product description",
      "url": "https://example.com/product",
      "rawData": {},
      "apiData": null
    }
  ],
  "apiResponses": []
}
```

## Configuration

Edit the `CONFIG` object in `scraper.js` to customize:

- `url`: Target page URL
- `scrollPause`: Milliseconds to wait between scrolls (default: 2000)
- `maxScrolls`: Maximum scroll attempts (default: 50)
- `outputDir`: Output directory path (default: './output')
- `outputFile`: Output filename (default: 'enerpac_products.json')

## How It Works

1. **Launch Browser**: Starts Chromium with Playwright
2. **Navigate**: Loads the target category page
3. **API Interception**: Monitors network traffic for API calls containing product data
4. **Auto-Scroll**: Scrolls to the bottom repeatedly to trigger lazy loading
5. **Extract Data**: Uses multiple selector strategies to find and extract product information
6. **Enrich Data**: Combines DOM data with captured API responses
7. **Save Results**: Outputs everything to a JSON file

## Troubleshooting

### No products found
- The page structure may have changed
- Check the browser console for errors when running in visual mode
- Inspect the page HTML to identify the correct product selectors
- Update the selector arrays in `extractProducts()` function

### Incomplete data
- Increase `scrollPause` value if products aren't loading fast enough
- Increase `maxScrolls` if not all products are loading
- Check API responses in output for additional data

### Network errors
- Ensure you have internet connectivity
- The site may be blocking automated access (try adjusting user agent)
- Add delays or randomization to appear more human-like

## Customization

### Adding Custom Selectors

Edit the selector arrays in the `extractProducts()` function:

```javascript
const selectors = [
  '.your-custom-selector',
  '.product-item',
  // ... more selectors
];
```

### Filtering API Calls

Modify the API response handler to capture specific endpoints:

```javascript
page.on('response', async (response) => {
  const url = response.url();
  if (url.includes('your-specific-api-endpoint')) {
    // ... capture logic
  }
});
```

## Development

The scraper is designed to be easily extensible:

- `autoScroll()`: Handles infinite scroll logic
- `extractProducts()`: DOM-based data extraction
- `scrapeEnerpac()`: Main orchestration function
- API interception: Captures background network calls

## License

MIT

## Notes

- This scraper is for educational and competitive analysis purposes
- Respect the target website's robots.txt and terms of service
- Consider rate limiting for production use
- Some websites may block automated access
