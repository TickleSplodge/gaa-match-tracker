import puppeteer from 'puppeteer-core';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  
  // Capture console messages
  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE] ${msg.type().toUpperCase()}: ${msg.text()}`);
  });

  // Capture page errors
  page.on('pageerror', err => {
    console.error(`[BROWSER PAGE ERROR]: ${err.toString()}`);
  });

  console.log('Navigating to http://localhost:5173/login...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });

  // Take a screenshot before click
  await page.screenshot({ path: 'before_click.png' });
  console.log('Screenshot saved to before_click.png');

  // Find the Google button
  console.log('Searching for Google button...');
  const buttons = await page.$$('button');
  let googleButton = null;
  for (const btn of buttons) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text.includes('Google')) {
      googleButton = btn;
      break;
    }
  }

  if (googleButton) {
    console.log('Google button found! Clicking it...');
    await googleButton.click();
    
    // Wait for 3 seconds to see what happens
    console.log('Waiting 3 seconds for response...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Take a screenshot after click
    await page.screenshot({ path: 'after_click.png' });
    console.log('Screenshot saved to after_click.png');
    console.log('Current URL:', page.url());
  } else {
    console.error('Google button NOT found!');
  }

  await browser.close();
}

run().catch(console.error);
