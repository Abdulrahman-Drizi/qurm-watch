const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.TEST_URL || 'http://127.0.0.1:4173';
async function run(){
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try{
    for(const width of [1280,390]){
      const page=await browser.newPage({viewport:{width,height:900}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error') console.warn('Browser console:',m.location().url,m.text());});
      const button=name=>page.getByRole('button',{name,exact:true});
      const click=name=>button(name).click();
      const title='Journey '+width;
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await button('Play the lagoon demo').waitFor();
      await click('Report debris');
      await page.locator('.sample-preset-btn').first().click();
      await page.getByText('Prepared sample, not AI output',{exact:true}).waitFor();
      await page.getByText(/Potential entanglement risk for roots and wildlife/).waitFor();
      await click('More');
      await click('Live cases');
      await click('Report');
      await page.locator('input[type=file]').setInputFiles(path.resolve('public/images/before.jpg'));
      await page.getByText('AI unavailable, mark the debris yourself').waitFor();
      const img=page.locator('.annotated-frame img');
      await img.scrollIntoViewIfNeeded();
      const rect=await img.boundingBox();
      const from={x:rect.x+rect.width*.2,y:rect.y+rect.height*.3};
      const to={x:rect.x+rect.width*.7,y:rect.y+rect.height*.6};
      if(width===390){
        const touch=await page.context().newCDPSession(page);
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
        await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await page.mouse.move(from.x,from.y);
        await page.mouse.down();
        await page.mouse.move(to.x,to.y);
        await page.mouse.up();
      }
      await page.getByText('Marked by reporter',{exact:true}).waitFor();
      await page.getByLabel('Report Title').fill(title);
      const location=page.getByRole('button',{name:/Confirm & Set Location/});
      await location.click();
      // A placed pin must stay put, and stay in view, after going back to edit the note.
      const map=page.locator('.map-canvas');
      const spot=page.locator('.wizard-step-body .mono-chip').first();
      await map.scrollIntoViewIfNeeded();
      const area=await map.boundingBox();
      await map.click({position:{x:area.width*.3,y:area.height*.6}});
      await page.getByText('Manually pinned on map').waitFor();
      const placed=await spot.innerText();
      await page.getByRole('button',{name:/Back/}).click();
      await location.click();
      assert.equal(await spot.innerText(),placed);
      const pin=await page.locator('path[fill="#38bdf8"]').boundingBox();
      const view=await map.boundingBox();
      assert.ok(pin && pin.x>=view.x && pin.x<=view.x+view.width && pin.y>=view.y && pin.y<=view.y+view.height,'pin in view '+width);
      await click('Submit Pollution Report');
      await page.getByText('Report Submitted',{exact:true}).waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'report width '+width);
      await click('Cleanups');
      const queue=page.locator('.queue-item').filter({hasText:title});
      await queue.click();
      await click('Approve & Assign');
      await click('Cleanup Crew Field Mode');
      const card=page.locator('.crew-card').filter({hasText:title});
      assert.equal(await card.locator('input[type=file]').count(),0);
      await card.getByRole('button',{name:'Start Cleanup'}).click();
      await card.locator('input[type=file]').setInputFiles(path.resolve('public/images/after.jpg'));
      await card.getByText('Awaiting Verification',{exact:true}).waitFor();
      assert.equal(await card.getByRole('button',{name:'Start Cleanup'}).count(),0);
      assert.equal(await card.getByRole('button',{name:'Flag Inaccessible'}).count(),0);
      assert.equal(await card.locator('input[type=file]').count(),0);
      await click('Caretaker Dashboard');
      await queue.click();
      await page.getByText('Review both photos and decide whether the debris was removed.').waitFor();
      fs.mkdirSync('docs/screenshots',{recursive:true});
      await page.screenshot({path:'docs/screenshots/journey-'+width+'.png'});
      await page.getByRole('button',{name:/Verify Removal/}).click();
      await queue.getByText('Verified',{exact:true}).waitFor();
      for(const name of ['Approve & Assign','Assign crew','Approve Only','Mark Duplicate','Reject Report'])
        assert.equal(await button(name).count(),0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'cleanups width '+width);
      await page.reload({waitUntil:'domcontentloaded'});
      await click('Cleanups');
      await queue.getByText('Verified',{exact:true}).waitFor();
      if(process.env.CHECK_SYNC){
        await page.getByText('Live, synced',{exact:true}).waitFor();
        const second=await browser.newPage();
        await second.goto(base,{waitUntil:'domcontentloaded'});
        await second.getByRole('button',{name:'Cleanups',exact:true}).click();
        const copy=second.locator('.queue-item').filter({hasText:title});
        await copy.getByText('Verified',{exact:true}).waitFor();
        await copy.click();
        const src=await second.locator('.ops-detail .annotated-frame img').getAttribute('src');
        assert.match(src,/\/uploads\//);
        assert.equal((await second.request.get(new URL(src,base).href)).status(),200);
        await second.close();
      }
      await click('Simulation');
      await click('Guided demo');
      await page.waitForFunction(()=>Number(document.querySelector('.scrubber')?.value) > .25);
      await click('Pause');await click('Verified');
      await page.getByLabel('Camera view').selectOption('Root level');
      await page.getByLabel('Story timeline').focus();
      await page.keyboard.press('End');
      await button('Open live workflow').waitFor();
      await page.getByText('Simulation. Illustrative site and tide, not a forecast.').waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'simulation width '+width);
      await click('More');
      await click('Evidence');
      await page.getByText(/Timed field tests: 0/).waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS report, manual marking, assign, clean, verify, reload, simulation and evidence at '+width+'px');
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
