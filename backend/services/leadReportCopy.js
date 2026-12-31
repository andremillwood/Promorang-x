// Customer-facing report wording, not a lead scoring or CRM contract.
const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));
const qualificationDisclosure = 'This report is a planning self-assessment based on your answers, not measured demand, a prediction, or guaranteed outcomes.';
function leadReportCopy(result,reportUrl) {
  const moves = Array.isArray(result.moves) ? result.moves : [];
  return {
    content:`<p>${qualificationDisclosure}</p><p>${escapeHtml(result.insight)}</p><h3>Suggested next actions</h3><ol>${moves.map(move=>`<li style="margin-bottom:8px">${escapeHtml(move)}</li>`).join('')}</ol><p>PROMORANG will only send ongoing marketing when you explicitly opted in.</p>`,
    text:`${result.name}\n\n${qualificationDisclosure}\n\n${result.insight}\n\nSuggested next actions:\n${moves.map((m,i)=>`${i+1}. ${m}`).join('\n')}\n\n${reportUrl}`,
  };
}
module.exports={leadReportCopy};
