jest.mock('../../lib/supabase', () => ({ supabase: null }));
const { createPeopleExperienceService } = require('../../services/peopleExperienceService');

function fakeDb(result) {
  const writes = [];
  return {
    writes,
    from(table) {
      return {
        upsert(value) {
          writes.push({ table, value });
          return { select: () => ({ maybeSingle: async () => result }) };
        }
      };
    }
  };
}

beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

test('explicit aim save returns the persisted row, not a synthetic success', async () => {
  const db = fakeDb({ data: { aim: 'food' }, error: null });
  await expect(createPeopleExperienceService(db).setCardAim('member-1', 'food')).resolves.toEqual({ aim: 'food', label: 'Food' });
  expect(db.writes).toEqual([{ table: 'promocard_member_aims', value: { user_id: 'member-1', aim: 'food', updated_at: expect.any(String) } }]);
});

test.each([
  { data: null, error: { code: 'PGRST205', message: 'schema cache missing relation' } },
  { data: null, error: null },
  { data: { aim: 'tonight' }, error: null },
])('failed or nonpersisted write is reported as failure: %j', async (result) => {
  await expect(createPeopleExperienceService(fakeDb(result)).setCardAim('member-1', 'food')).rejects.toThrow('Could not save your PromoCard aim');
  expect(console.warn).toHaveBeenCalled();
});

test('unsupported aim fails before any write', async () => {
  const db = fakeDb({ data: { aim: 'food' }, error: null });
  await expect(createPeopleExperienceService(db).setCardAim('member-1', 'wallet')).rejects.toThrow('Pick Kingston After Dark');
  expect(db.writes).toHaveLength(0);
});
