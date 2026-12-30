// Expo's web renderer only. Intercept every request and never call a live provider.
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const stage = process.argv[2];
if (!['before', 'after'].includes(stage)) throw Error('Choose before or after');
const root = path.resolve(process.argv[3]);
(async()=>{
  const browser = await chromium.launch({channel:"chrome"});
  for(const route of ['discover','vault']){
    const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    page.on('pageerror', e=>{
      console.error(e.message.slice(0,110));
      if(stage==='after') process.exitCode=1;
    });
    await page.addInitScript(()=>{
      const id='22222222-2222-4222-8222-222222222222';
      localStorage['sb-review-auth-token']=JSON.stringify({access_token:'review', refresh_token:'local', expires_at:2000000000, token_type:'bearer',user:{id,email:'review@example.test',user_metadata:{full_name:'Review Member'},app_metadata:{}}});
      localStorage['@promorang_onboarding_complete:'+id]='true';
    });
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin==='http://127.0.0.1:5395'){
        const file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(r.request().isNavigationRequest()?'.html':''));
        if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
      }
      if(u.pathname.endsWith('user_roles'))return r.fulfill({json:[{role:'participant'}]});
      if(u.pathname.endsWith('user_preferences'))return r.fulfill({json:{user_id:'22222222-2222-4222-8222-222222222222'}});
      return r.fulfill({json:[]});
    });
    await page.goto('http://127.0.0.1:5395/'+route);
    await page.getByText('Card',{exact:true}).last().waitFor({state:'visible',timeout:15000});
    await page.waitForTimeout(3200);
    console.log(page.url(),(await page.locator('body').innerText()).slice(-130));
    await page.screenshot({path:'docs/design/v3/evidence/'+stage+'-expo-'+route+'.jpg'});
    if(stage==='after'){
      const shortcut = route==='discover' ? 'People' : 'Earn';
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:844});
        for(const label of ['Home','Discover','Ask / Post','Card','Vault']){
          await page.getByText(label,{exact:true}).last().waitFor({state:'visible',timeout:3000});
        }
        const target=page.getByRole('button',{name:shortcut,exact:true});
        const box=await target.boundingBox({timeout:3000});
        if(!box || box.x<0 || box.x+box.width>width || box.height<44)throw Error(shortcut+' at '+width);
      }
      await page.getByRole('button',{name:shortcut,exact:true}).click({timeout:3000});
      await page.waitForURL('**/'+shortcut.toLowerCase(),{timeout:5000});
      console.log('Reached '+shortcut);
    }
    await page.close();
  }
  await browser.close();
})().catch(e=>{ console.error(e.message);process.exit(1) });
