import { formatDateTime } from '../../src/domain/dates';

describe('formatDateTime', () => {
  it('pads day, month, hour and minute', () => {
    expect(formatDateTime(new Date(2026, 0, 5, 9, 7).getTime())).toBe('05/01 09:07');
  });

  it('uses the 24-hour clock', () => {
    expect(formatDateTime(new Date(2026, 10, 28, 14, 32).getTime())).toBe('28/11 14:32');
  });
});
