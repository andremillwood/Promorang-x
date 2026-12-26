// Founder hold: reopening requires an explicitly approved, separately reviewed release.
function assertPiecesReleaseClearance() {
  const error = new Error('Pieces market mutations are on hold pending clearance');
  error.code = 'PIECES_RELEASE_HOLD';
  error.status = 503;
  throw error;
}

module.exports = { assertPiecesReleaseClearance };
