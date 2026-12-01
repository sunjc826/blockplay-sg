import { expect, it } from 'vitest';
import { createTelemetry, type TelemetryReport } from './telemetry';

function setup() {
  let time = 0;
  const sent: TelemetryReport[] = [];
  const telemetry = createTelemetry('visit', () => time, report => sent.push(report));
  return { telemetry, sent, wait: (seconds: number) => { time += seconds * 1000; } };
}

it('counts page time only while the page is in view', () => {
  const { telemetry, sent, wait } = setup();
  wait(30); telemetry.setVisible(false);
  wait(600); telemetry.setVisible(true);
  wait(12); telemetry.flush();
  expect(sent).toEqual([{ id: 'visit', page: 30, plays: [] }, { id: 'visit', page: 12, plays: [] }]);
  telemetry.flush();
  expect(sent).toHaveLength(2);
});

it('reports a game once it is played, with the time each weapon was in hand', () => {
  const { telemetry, sent, wait } = setup();
  const play = telemetry.play('tdm', 'bishan', false);
  play.sample(false, 'sar21-inspired'); wait(20); telemetry.flush();
  expect(sent[0].plays).toEqual([]);
  play.sample(true, 'sar21-inspired'); wait(40);
  play.sample(true, 'p30-inspired'); wait(10);
  play.sample(false, 'p30-inspired'); wait(5);
  telemetry.flush();
  expect(sent[1].plays).toEqual([{ mode: 'tdm', map: 'bishan', online: false, start: true, seconds: 50, weapons: { 'sar21-inspired': [40, 1], 'p30-inspired': [10, 1] } }]);
  play.sample(true, 'p30-inspired'); wait(30); play.end();
  expect(sent[2]).toEqual({ id: 'visit', page: 30, plays: [{ mode: 'tdm', map: 'bishan', online: false, start: false, seconds: 30, weapons: { 'p30-inspired': [30, 0] } }] });
  wait(10); telemetry.flush();
  expect(sent[3].plays).toEqual([]);
});

it('leaves out a game that never got past loading', () => {
  const { telemetry, sent, wait } = setup();
  const play = telemetry.play('world', 'marina-bay', false);
  play.sample(false, 'sar21-inspired'); wait(8); play.end();
  expect(sent).toEqual([{ id: 'visit', page: 8, plays: [] }]);
});
