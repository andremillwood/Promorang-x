jest.mock('../../lib/supabase', () => ({ supabase: null }));
const { getMyCrew } = require('../../services/worldCrewService');

function database(...responses) {
  const query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    maybeSingle: jest.fn(async () => responses.shift()),
  };
  return { from: jest.fn(() => query), query };
}

const strictRead = { strictRead: true };

it('returns an empty result only after a successful empty membership read', async () => {
  const db = database({data:null, error:null});
  await expect(getMyCrew('viewer', db, strictRead)).resolves.toBeNull();
  expect(db.query.eq).toHaveBeenCalledWith('user_id', 'viewer');
  expect(db.from).toHaveBeenCalledTimes(1);
});

it('does not treat failed or ambiguous membership reads as no crew', async () => {
  const error = {message:'private diagnostic'};
  await expect(getMyCrew('viewer', database({error}), strictRead)).rejects.toThrow('Crew unavailable');
  await expect(getMyCrew('viewer', database({error}))).resolves.toBeNull();
});

it('distinguishes a missing crew record from no membership', async () => {
  const db = database({data:{crew_id:'crew'}}, {data:null});
  await expect(getMyCrew('viewer', db, strictRead)).rejects.toThrow('Crew unavailable');
  expect(db.query.eq).toHaveBeenCalledWith('id', 'crew');
});
