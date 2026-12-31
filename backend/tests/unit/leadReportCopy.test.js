const {leadReportCopy}=require('../../services/leadReportCopy');
test('omits simulated numerical signals and labels the report as self-assessment',()=>{
 const p=leadReportCopy({name:'Planning exercise',score:86,insight:'A possible audience',moves:['Review <budget>']},'https://example.test/free/sponsor');
 expect(p.content).not.toMatch(/86\/100|Your signal/);
 expect(p.text).not.toMatch(/86\/100|Score:/);
 expect(p.content).toContain('not measured demand, a prediction, or guaranteed outcomes');
 expect(p.text).toContain('Suggested next actions');
 expect(p.content).toContain('&lt;budget&gt;');
 expect(p.text).toContain('https://example.test/free/sponsor');
});
