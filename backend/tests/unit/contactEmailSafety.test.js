const mockSend = jest.fn();
const mockInsert = jest.fn();
const mockFrom = jest.fn();
jest.mock('resend',()=>({Resend:jest.fn().mockImplementation(()=>({emails:{send:mockSend}}))}));
jest.mock('../../lib/supabase',()=>({supabase:{from:mockFrom}}));
const router = require('../../api/email');
const handler = router.stack.find(layer=>layer.route?.path==='/contact').route.stack[0].handle;
const initialEnv={...process.env};
const base={first_name:'Renée',last_name:"O'Neil",email:'Renee+inquiry@example.test',topic:'partnership',subject:'Réservation & scope',message:'Hello.\nCan we discuss? 😊'};
async function contact(body=base) {
  const res={status:jest.fn().mockReturnThis(),json:jest.fn().mockReturnThis()};
  await handler({body},res);
  return {status:res.status.mock.calls[0][0],body:res.json.mock.calls[0][0]};
}
beforeEach(()=>{
  process.env.RESEND_API_KEY='test-provider-key-not-real';
  process.env.SUPPORT_EMAIL='support@example.test';
  process.env.ADMIN_ALERT_EMAIL='admin@example.test';
  mockSend.mockReset().mockResolvedValue({data:{id:'synthetic-provider-id'},error:null});
  mockInsert.mockReset().mockResolvedValue({error:null});
  mockFrom.mockReset().mockImplementation(table=>{
    if(table==='users')return {select:()=>({eq:()=>({maybeSingle:async()=>({data:{id:'support-fixture'},error:null})})})};
    if(table==='email_events')return {insert:mockInsert};
    throw Error('Unexpected synthetic table');
  });
  jest.spyOn(console,'log').mockImplementation(()=>{});
  jest.spyOn(console,'error').mockImplementation(()=>{});
  jest.spyOn(console,'warn').mockImplementation(()=>{});
});
afterEach(()=>{
  process.env={...initialEnv};
  jest.restoreAllMocks();
});
test('preserves valid multi-language content, bare reply address, configured recipient and acceptance ID',async()=>{
  expect(await contact()).toEqual({status:200,body:{success:true,result:{success:true,messageId:'synthetic-provider-id'}}});
  const sent=mockSend.mock.calls[0][0];
  expect(sent.to).toEqual(['support@example.test']);
  expect(sent.replyTo).toBe('renee+inquiry@example.test');
  expect(sent.subject).toBe('Contact: Réservation & scope');
  expect(sent.html).toContain('Renée O&#39;Neil');
  expect(sent.html).toContain('Réservation &amp; scope');
  expect(sent.html).toContain('Hello.\nCan we discuss? 😊');
  expect(sent.text).toContain("Name: Renée O'Neil");
  expect(sent.text).toContain('Hello.\nCan we discuss? 😊');
  expect(sent.tags).toEqual([{name:'type',value:'contact-request'}]);
  expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({email_type:'contact-request',metadata:expect.objectContaining({subject:'Public contact request',message_id:'synthetic-provider-id'})}));
  expect(JSON.stringify(mockInsert.mock.calls)).not.toMatch(/Réservation|Renée|renee\+inquiry|Can we discuss/);
});
test('escapes every HTML text sink and preheader, single-line header controls, and URL-encodes address/subject separately',async()=>{
  const input={first_name:'<img src=x onerror="bad">',last_name:'&<svg>',email:"a'&+?%#@example.test",topic:'<a href="bad">x</a>',subject:'Quote "<script>bad</script>"\r\nBcc: outside@example.test\u0000#&?=😊',message:'<iframe src="bad"></iframe>\nLine two & "quote"\u0000'};
  expect((await contact(input)).status).toBe(200);
  const sent=mockSend.mock.calls[0][0];
  expect(sent.subject).toBe('Contact: Quote "<script>bad</script>" Bcc: outside@example.test #&?=😊');
  expect(sent.subject).not.toMatch(/[\r\n\u0000]/);
  expect(sent.replyTo).toBe("a'&+?%#@example.test");
  const html=sent.html;
  expect(html).not.toMatch(/<img src=x|<svg>|<a href="bad">|<script>bad|<iframe src="bad">/);
  expect(html).toContain('&lt;img src=x onerror=&quot;bad&quot;&gt;');
  expect(html).toContain('&amp;&lt;svg&gt;');
  expect(html).toContain('a&#39;&amp;+?%#@example.test');
  expect(html).toContain('&lt;a href=&quot;bad&quot;&gt;x&lt;/a&gt;');
  expect(html).toContain('Quote &quot;&lt;script&gt;bad&lt;/script&gt;&quot; Bcc: outside@example.test');
  expect(html).toContain('&lt;iframe src=&quot;bad&quot;&gt;&lt;/iframe&gt;\nLine two &amp; &quot;quote&quot;');
  const link=html.match(/href="(mailto:a%27%26%2B%3F%25%23@example\.test\?subject=[^"]+)"/)[1];
  const [address,query]=link.split('?');
  expect(decodeURIComponent(address.slice(7))).toBe(input.email);
  expect(new URLSearchParams(query).get('subject')).toBe('Re: Quote "<script>bad</script>" Bcc: outside@example.test #&?=😊');
  expect([...new URLSearchParams(query).keys()]).toEqual(['subject']);
  expect(sent.to).toEqual(['support@example.test']);
  expect(sent.text).toContain('<iframe src="bad"></iframe>\nLine two & "quote"');
  expect(sent.text).not.toContain('\u0000');
  expect(JSON.stringify(mockInsert.mock.calls)).not.toMatch(/outside@example|<script>|iframe|a'&/);
});
test.each(['a"@example.test','a\r\n@example.test','a\u0000@example.test','a@example.test,b@example.test','a@example.test,b.test','a@example.test?cc=x','a@example.test#fragment','a@example.test/path','a@example.test%0A','a@example..test','a..b@example.test','a@-invalid.test','a@example.test;bad','a@example.test>'])('rejects malformed or ambiguous reply address %j without provider or CRM writes',async email=>{
  expect((await contact({...base,email})).status).toBe(400);
  expect(mockSend).not.toHaveBeenCalled();
  expect(mockFrom).not.toHaveBeenCalled();
});
test('keeps camelCase compatibility and falls back to configured admin mailbox without changing recipient selection',async()=>{
  delete process.env.SUPPORT_EMAIL;
  const res=await contact({firstName:'André',lastName:'Example',email:'A+Case@example.test',subject:'A subject',message:'A message'});
  expect(res.status).toBe(200);
  expect(mockSend.mock.calls[0][0]).toMatchObject({to:['admin@example.test'],replyTo:'a+case@example.test'});
});
test('unconfigured provider never calls fallback mock or logs caller subject',async()=>{
  delete process.env.RESEND_API_KEY;
  expect(await contact()).toEqual({status:503,body:{success:false,error:'Contact service is temporarily unavailable.'}});
  expect(mockSend).not.toHaveBeenCalled();
  expect(mockFrom).not.toHaveBeenCalled();
  expect(console.log).not.toHaveBeenCalled();
});
test.each([{data:null,error:null},{data:{},error:null},{data:{id:'  '},error:null},{data:{id:'mock-email-id-123'},error:null},{data:null,error:{message:'provider echoed Private contact details'} }])('does not claim submission when provider outcome is missing, simulated or rejected',async outcome=>{
  mockSend.mockResolvedValue(outcome);
  const res=await contact();
  expect(res.status).toBe(502);
  expect(res.body).toEqual({success:false,error:'Could not submit the contact request. Please try again.'});
  expect(mockInsert).not.toHaveBeenCalled();
  expect(JSON.stringify(console.error.mock.calls)).not.toContain('Private contact details');
});
test('redacts thrown provider failures and never echoes private details',async()=>{
  mockSend.mockRejectedValue(new Error('provider echoed Private contact details'));
  expect((await contact()).body).toEqual({success:false,error:'Could not submit the contact request. Please try again.'});
  expect(JSON.stringify(console.error.mock.calls)).not.toContain('Private contact details');
});
