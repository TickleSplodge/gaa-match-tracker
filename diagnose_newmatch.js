import puppeteer from 'puppeteer-core';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  
  // Capture page errors
  page.on('pageerror', err => {
    console.error(`[BROWSER PAGE ERROR]: ${err.toString()}`);
  });

  const email = `diag-${Date.now()}@test.com`;
  
  // Register a user to get to the authenticated layout
  console.log('Registering user...');
  await page.goto('http://localhost:5173/register', { waitUntil: 'networkidle2' });
  await page.waitForSelector('#email');
  await page.type('#email', email);
  await page.type('#password', 'password123');
  const submitBtn = await page.$('button[type="submit"]');
  await submitBtn.click();
  await page.waitForFunction(() => !window.location.pathname.includes('/register'));

  // Navigate to /new-match
  console.log('Navigating to /new-match...');
  await page.goto('http://localhost:5173/new-match', { waitUntil: 'networkidle2' });
  await page.waitForSelector('input[placeholder="Home team name"]');

  // Take desktop screenshot (1024x768)
  await page.setViewport({ width: 1024, height: 768 });
  await page.screenshot({ path: 'newmatch-desktop.png' });
  console.log('Desktop screenshot saved.');

  // Set viewport to mobile size (375x812)
  await page.setViewport({ width: 375, height: 812 });
  await new Promise(resolve => setTimeout(resolve, 1000));
  await page.screenshot({ path: 'newmatch-mobile.png' });
  console.log('Mobile screenshot saved.');

  await browser.close();
}

run().catch(console.error);
