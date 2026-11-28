describe('smoke', () => {
  it('runs in Lisbon timezone', () => {
    expect(new Date(2026, 6, 1).getTimezoneOffset()).toBe(-60); // WEST (verão)
  });
});
