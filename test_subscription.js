import puppeteer from 'puppeteer-core';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  
  // Set a standard viewport size
  await page.setViewport({ width: 1024, height: 768 });
  
  // Capture console messages
  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE] ${msg.type().toUpperCase()}: ${msg.text()}`);
  });

  // Capture page errors
  page.on('pageerror', err => {
    console.error(`[BROWSER PAGE ERROR]: ${err.toString()}`);
  });

  // Unique users for this test run
  const timestamp = Date.now();
  const user1Email = `u1-${timestamp}@test.com`;
  const user2Email = `u2-${timestamp}@test.com`;
  const testPassword = 'password123';
  const matchTeamA = `Ballygunner-${timestamp}`;
  const matchTeamB = `Mount Sion-${timestamp}`;

  console.log(`User 1: ${user1Email}`);
  console.log(`User 2: ${user2Email}`);

  // Helper function to register a user
  const registerUser = async (email, password) => {
    console.log(`Registering user: ${email}...`);
    await page.goto('http://localhost:5173/register', { waitUntil: 'networkidle2' });
    await page.waitForSelector('#email');
    await page.type('#email', email);
    await page.type('#password', password);
    
    // Select Register submit button
    const submitBtn = await page.$('button[type="submit"]');
    await submitBtn.click();
    
    // Wait until URL changes to dashboard
    await page.waitForFunction(() => !window.location.pathname.includes('/register') && !window.location.pathname.includes('/login'));
    console.log(`Registration successful for ${email}, navigated to ${page.url()}`);
  };

  // Helper function to log out
  const logoutUser = async () => {
    console.log('Logging out...');
    await page.waitForSelector('header button[aria-label="User profile menu"]');
    await page.click('header button[aria-label="User profile menu"]');
    
    await page.waitForFunction(
      () => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const logoutBtn = buttons.find(b => b.textContent.includes('Logout'));
        if (logoutBtn) {
          logoutBtn.click();
          return true;
        }
        return false;
      }
    );
    await page.waitForFunction(() => window.location.pathname.includes('/login'));
    console.log(`Logout complete, navigated to ${page.url()}`);
  };

  // Helper function to log in
  const loginUser = async (email, password) => {
    console.log(`Logging in: ${email}...`);
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });
    await page.waitForSelector('#email');
    await page.type('#email', email);
    await page.type('#password', password);
    
    const submitBtn = await page.$('button[type="submit"]');
    await submitBtn.click();
    
    await page.waitForFunction(() => !window.location.pathname.includes('/login'));
    console.log(`Login successful for ${email}, navigated to ${page.url()}`);
  };

  // 1. Register User 1
  await registerUser(user1Email, testPassword);

  // 2. User 1 creates a Live Match
  console.log('User 1 creating a live match...');
  await page.goto('http://localhost:5173/new-match', { waitUntil: 'networkidle2' });
  
  // Wait for the desktop team inputs
  await page.waitForSelector('div.hidden.sm\\:grid input[placeholder="Home team name"]');
  
  // Clear default "Ballygunner" value in home team name input
  await page.evaluate(() => {
    const homeInput = document.querySelector('div.hidden.sm\\:grid input[placeholder="Home team name"]');
    if (homeInput) {
      homeInput.value = '';
      homeInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const awayInput = document.querySelector('div.hidden.sm\\:grid input[placeholder="Away team name"]');
    if (awayInput) {
      awayInput.value = '';
      awayInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  // Type unique team names
  console.log('Typing Team A name...');
  await page.type('div.hidden.sm\\:grid input[placeholder="Home team name"]', matchTeamA);
  
  console.log('Typing Team B name...');
  await page.type('div.hidden.sm\\:grid input[placeholder="Away team name"]', matchTeamB);

  // Take screenshot to see if the form is filled properly
  await page.screenshot({ path: 'screenshot-1-newmatch-filled.png' });
  console.log('Saved screenshot-1-newmatch-filled.png');

  // Click "Save as Live"
  console.log('Clicking Save as Live...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const liveBtn = buttons.find(b => b.textContent.includes('Save as Live'));
    if (liveBtn) liveBtn.click();
  });

  // Wait a small delay and take another screenshot to debug
  await new Promise(resolve => setTimeout(resolve, 1500));
  await page.screenshot({ path: 'screenshot-2-after-click.png' });
  console.log('Saved screenshot-2-after-click.png');

  // Wait for redirect back to Dashboard
  await page.waitForFunction(() => window.location.pathname === '/', { timeout: 10000 });
  console.log('Created match, navigated to:', page.url());

  // Let's find the created match ID
  const matchesData = await page.evaluate(() => localStorage.getItem('gaa_matches'));
  const matches = JSON.parse(matchesData || '[]');
  const createdMatch = matches.find(m => m.team_a_name === matchTeamA);
  if (!createdMatch) {
    throw new Error('Created match not found in mock local storage!');
  }
  const matchId = createdMatch.id;
  console.log(`Created match ID: ${matchId}`);

  // 3. Log out User 1
  await logoutUser();

  // 4. Register User 2
  await registerUser(user2Email, testPassword);

  // 5. Verify User 2 sees the live match under "Live Matches" on Dashboard
  console.log('Verifying Live Match exists on User 2 Dashboard...');
  await page.waitForSelector('span.animate-ping');
  
  const hasLiveMatchCard = await page.evaluate((teamA) => {
    return document.body.textContent.includes(teamA);
  }, matchTeamA);
  
  if (!hasLiveMatchCard) {
    throw new Error('Live match card is not displayed on User 2 dashboard!');
  }
  console.log('Live match card verified on User 2 Dashboard!');

  // 6. User 2 navigates to match details, verifies Spectator mode, and Subscribes
  console.log(`User 2 navigating to match detail: /match/${matchId}`);
  await page.goto(`http://localhost:5173/match/${matchId}`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('h1');
  
  const titleText = await page.evaluate(() => document.querySelector('h1').textContent);
  console.log(`Page title is: "${titleText}" (Should be "Match Details" NOT "Edit Match")`);
  if (titleText.includes('Edit Match')) {
    throw new Error('User 2 was shown Scorer/Edit Match view instead of Spectator view!');
  }

  // Find and click the Subscribe button
  console.log('Subscribing User 2...');
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Subscribe'));
    if (btn) {
      console.log('Found Subscribe button. Clicking it...');
      btn.click();
    } else {
      console.log('Subscribe button NOT found!');
    }
  });

  // Wait 1 second and take screenshot
  await new Promise(resolve => setTimeout(resolve, 1500));
  await page.screenshot({ path: 'screenshot-3-after-subscribe.png' });
  console.log('Saved screenshot-3-after-subscribe.png');

  // Verify button changes to Unsubscribe
  await page.waitForFunction(
    () => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Unsubscribe'));
      return btn !== undefined;
    },
    { timeout: 5000 }
  );
  console.log('User 2 subscription verified (button says Unsubscribe).');

  // 7. Log out User 2
  await logoutUser();

  // 8. Log in User 1 and finalize the match
  await loginUser(user1Email, testPassword);
  console.log(`User 1 navigating to match detail: /match/${matchId}`);
  await page.goto(`http://localhost:5173/match/${matchId}`, { waitUntil: 'networkidle2' });
  
  // Verify User 1 sees Edit Match
  const creatorTitle = await page.evaluate(() => document.querySelector('h1').textContent);
  console.log(`Page title for Creator is: "${creatorTitle}"`);
  if (!creatorTitle.includes('Edit Match')) {
    throw new Error('User 1 was not shown Edit Match view!');
  }

  // Click "Full Time" badge
  console.log('Changing match status to Final (Full Time)...');
  await page.evaluate(() => {
    const badges = Array.from(document.querySelectorAll('.cursor-pointer'));
    const ftBadge = badges.find(b => b.textContent.includes('Full Time'));
    if (ftBadge) ftBadge.click();
  });

  // Click "Save Changes"
  console.log('Saving changes as completed...');
  await page.evaluate(() => {
    const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Save Changes'));
    if (saveBtn) saveBtn.click();
  });

  // Wait for update to complete
  await new Promise(resolve => setTimeout(resolve, 1500));
  console.log('Match completed and saved by User 1.');

  // 9. Log out User 1
  await logoutUser();

  // 10. Log in User 2 and check History
  await loginUser(user2Email, testPassword);
  console.log('User 2 navigating to History archive...');
  await page.goto('http://localhost:5173/history', { waitUntil: 'networkidle2' });
  await page.waitForSelector('h1');

  // Verify the match appears in User 2's History list
  const inHistory = await page.evaluate((teamA) => {
    return document.body.textContent.includes(teamA);
  }, matchTeamA);

  if (!inHistory) {
    throw new Error('Completed match does not appear in User 2 watched history archive!');
  }
  console.log('Verification Success: Match appears in User 2 history archive!');

  await browser.close();
  console.log('End-to-End Test completed successfully!');
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
