import { mostFrequentFirst } from './sports';

describe('mostFrequentFirst', () => {
  it('sorts the sports by their activities and leaves out missing ones', () => {
    expect(mostFrequentFirst({ rowing: 1, cycling: 3, swimming: 0, running: 12 })).toEqual([
      { sport: 'running', activities: 12 },
      { sport: 'cycling', activities: 3 },
      { sport: 'rowing', activities: 1 },
    ]);
  });
});
