// Pläne aus dem Artefakt "Ringer Trainingspläne". Zeile: [Übung, Sätze x Wdh., Pause, RPE, Zusatz]; Abschnitt: ['#', Titel]
const N = {
  skips: 'Skips und A/B-Skips', fly: 'Fliegende Sprints (Maximalgeschwindigkeit)', hill: 'Hill Sprints', pogo: 'Pogo-Hops',
  hurdle: 'Hürdensprünge (Hurdle Hops)', broad: 'Standweitsprung', mob: 'Mobility-Abschluss', ssq: 'Einbein-Kniebeuge (Skater Squat)',
  bss: 'Bulgarian Split Squat', rdl: 'Rumänisches Kreuzheben', trapdl: 'Trap-Bar-Kreuzheben (schnell)', nordic: 'Nordic Curl',
  stepup: 'Half Step-Up', hip: 'Hip Thrust', calf: 'Wadenheben', wheel: 'Ab-Wheel oder Kabel-Rotation', farmer: 'Farmer Carry',
  ohtri: 'Trizepsstrecken über Kopf', curl: 'Hammer- oder Zottman-Curls', zsq: 'Zercher Squat', wpull: 'Klimmzug mit Zusatzgewicht',
  bench: 'Bankdrücken oder Schrägbank mit Kurzhanteln', wdip: 'Dips mit Zusatzgewicht', landrow: 'Einarmiges Landmine-Rudern',
  facepull: 'Face Pulls', lat: 'Seitheben', dipt: 'Dips plus T-Bar-Rudern als Paar', pu: 'Klimmzüge (Hypertrophie)',
  incl: 'Schrägbank Kurzhantel (Pause)', warm: 'Aufwärmen (Airbike)', n44: 'Tabata auf dem Airbike (Garage Strength)', cool: 'Abwärmen',
};
const r = (k, ...rest) => (k === '#' ? ['#', rest[0]] : [N[k], ...rest]);

const OFF = [
  { d: 'Mo', t: 'Athletik 1: Maximalgeschwindigkeit', min: '50 bis 60 min', note: 'Frisch nach dem lockeren Sonntag, 48 Stunden nach dem Beintag vom Samstag. Wenig Volumen, volle Qualität. Bei starkem Muskelkater (über 3 von 10) Läufe weglassen und nur Plyos machen.', rows: [
    r('#', 'Aufwärmen'), r('skips', '3 x 20 m', 'locker', '4'), r('#', 'Sprint'), r('fly', '5 x 20 m fliegend', '3 bis 4 min', '9 bis 10'),
    r('#', 'Plyos'), r('hurdle', '3 x 5', '2 min', '7 bis 8'), r('broad', '3 x 3', '2 min', '8'), r('mob', '8 min', '', '')] },
  { d: 'Di', t: 'Unterkörper Kraft (Zercher Squat)', min: '80 min', note: 'Schwerer Beintag 1. Sätze lassen 2 bis 3 Wiederholungen in Reserve. Zercher belastet Bizeps und oberen Rücken: Wenn die Klimmzüge am Mittwoch spürbar schwächer sind, dort einen Satz weniger machen.', rows: [
    r('zsq', '4 x 5', '3 bis 5 min', '7 bis 8'), r('bss', '3 x 6 bis 8 pro Seite', '2 bis 3 min', '8'), r('stepup', '3 x 8 pro Seite', '2 min', '7'),
    r('calf', '3 x 10 bis 12', '2 min', '8'), r('wheel', '3 x 8 bis 10', '2 min', '7'), r('farmer', '3 x 30 bis 40 m', '90 s', '7'),
    r('#', 'Arme (leicht, am Ende)'), r('ohtri', '2 x 10 bis 12', '90 s', '8'), r('curl', '2 x 10 bis 12', '90 s', '8')] },
  { d: 'Mi', t: 'Oberkörper Kraft', min: '70 min', note: 'Schwerer Oberkörpertag. 48 Stunden bis Freitag. Oberkörper erholt sich schneller als Beine.', rows: [
    r('wpull', '4 x 3 bis 5', '3 min', '7 bis 8'), r('bench', '4 x 4 bis 6', '3 min', '7 bis 8'), r('wdip', '3 x 5 bis 8', '2 bis 3 min', '8'),
    r('landrow', '3 x 6 bis 8 pro Arm', '2 bis 3 min', '8'), r('facepull', '3 x 12 bis 15', '2 min', '7'), r('lat', '4 x 12 bis 15', '2 min', '8')] },
  { d: 'Do', t: 'Athletik 2: Beschleunigung und Plyos', min: '45 bis 60 min', note: '48 Stunden nach dem Beintag, 48 Stunden vor dem nächsten. Beschleunigung ohne Maximalaufwand.', rows: [
    r('#', 'Aufwärmen'), r('skips', '3 x 20 m', 'locker', '4'), r('#', 'Sprint'), r('hill', '4 x 30 m', '3 bis 4 min', '8'),
    r('#', 'Plyos'), r('pogo', '3 x 15', '90 s', '7'), r('hurdle', '3 x 5', '2 min', '7 bis 8'), r('mob', '8 min', '', '')] },
  { d: 'Fr', t: 'Oberkörper Hypertrophie', min: '60 bis 70 min', note: 'Mehr Wiederholungen. Nur der letzte Satz der letzten Übung geht bis zum Muskelversagen. Der Samstag ist Beintag, deshalb hier nichts mit Beinen.', rows: [
    r('dipt', '3 x 9 bis 12', '2 min nach dem Paar', '8', 'Dips und T-Bar im Paar'), r('pu', '3 x 8 bis 12', '2 min', '8'), r('incl', '3 x 8 bis 12', '2 min', '8'),
    r('lat', '4 x 12 bis 15', '2 min', '8'), r('ohtri', '4 x 10 bis 12', '2 min', '8'), r('curl', '4 x 10 bis 12', '2 min', '8 bis 10')] },
  { d: 'Sa', t: 'Unterkörper Kraft (Hüftstreckung)', min: '60 bis 70 min', note: 'Schwerer Beintag 2. Nicht bis zum Muskelversagen, das verlängert die Erholung um 24 bis 48 Stunden.', rows: [
    r('trapdl', '4 x 3', '3 bis 5 min', '8', 'Schnell'), r('rdl', '3 x 6 bis 8', '3 min', '7 bis 8'), r('nordic', '3 x 5 bis 6', '2 bis 3 min', '8'), r('hip', '3 x 8 bis 10', '2 min', '8')] },
  { d: 'So', t: 'Intervalle (Airbike Tabata)', min: '30 bis 40 min', note: 'Airbike nach Garage Strength. Wenn die Läufe am Montag deutlich schlechter werden, den Sonntag auf 1 Runde kürzen oder die Einheit auf Donnerstag verlegen.', rows: [
    r('#', 'Aufwärmen'), r('warm', '10 min', '', '3 bis 4'), r('#', 'Intervalle'),
    r('n44', '2 Runden x 8 x (20 s hart, 10 s locker)', '3 min locker zwischen den Runden', '8'), r('#', 'Abwärmen'), r('cool', '5 bis 10 min', '', '2 bis 3')] },
];

const SAI = [
  { d: '1', t: 'Oberkörper A (Kraft)', min: '65 bis 80 min', note: 'Hohe Intensität, kein Muskelversagen. Abstand zu Einheit 3 mindestens 48 Stunden. Nicht direkt vor einem Grappling-Tag mit viel Griffarbeit.', rows: [
    r('wpull', '4 x 3 bis 5', '3 min', '7 bis 8'), r('bench', '4 x 4 bis 6', '3 min', '7 bis 8'), r('landrow', '3 x 6 bis 8 pro Arm', '2 bis 3 min', '7 bis 8'),
    r('wdip', '3 x 5 bis 8', '2 bis 3 min', '8'), r('facepull', '3 x 12 bis 15', '2 min', '7'), r('lat', '4 x 12 bis 15', '2 min', '8')] },
  { d: '2', t: 'Unterkörper Kraft', min: '70 bis 85 min', note: 'Nicht am Tag vor hartem Grappling. Wenn eine Grappling-Einheit direkt danach kommt, Sätze auf RPE 7 begrenzen. Nicht bis zum Versagen.', rows: [
    r('zsq', '4 x 4 bis 5', '3 bis 5 min', '7 bis 8'), r('rdl', '3 x 5 bis 6', '3 min', '7 bis 8'), r('ssq', '3 x 5 pro Seite', '2 bis 3 min', '7 bis 8'),
    r('nordic', '3 x 5', '2 bis 3 min', '8'), r('calf', '3 x 10 bis 12', '2 min', '8'), r('wheel', '3 x 8 bis 10', '2 min', '7'),
    r('#', 'Arme (leicht, am Ende)'), r('ohtri', '2 x 10 bis 12', '90 s', '8'), r('curl', '2 x 10 bis 12', '90 s', '8')] },
  { d: '3', t: 'Oberkörper B (Hypertrophie)', min: '60 bis 70 min', note: 'Mehr Wiederholungen, 1 bis 2 in Reserve. Nur der letzte Satz der letzten Übung geht bis zum Versagen. Mindestens 48 Stunden nach Einheit 1.', rows: [
    r('dipt', '3 x 9 bis 12', '2 min nach dem Paar', '8', 'Dips und T-Bar im Paar'), r('pu', '3 x 8 bis 12', '2 min', '8'), r('incl', '3 x 8 bis 12', '2 min', '8'),
    r('lat', '5 x 12 bis 15', '2 min', '8'), r('ohtri', '4 x 10 bis 12', '2 min', '8'), r('curl', '4 x 10 bis 12', '2 min', '8 bis 10')] },
  { d: '4', t: 'Athletik und Sprint (optional)', min: '45 bis 60 min', note: 'Kurz und schnell. Mindestens 48 Stunden nach der Beineinheit, nicht direkt vor hartem Grappling.', rows: [
    r('#', 'Aufwärmen'), r('skips', '3 x 20 m', 'locker', '4'), r('#', 'Sprint'), r('fly', '4 x 20 m fliegend', '3 bis 4 min', '9 bis 10'),
    r('#', 'Plyos'), r('pogo', '2 x 15', '90 s', '7'), r('hurdle', '3 x 5', '2 min', '7 bis 8'), r('broad', '3 x 3', '2 min', '8'), r('mob', '8 min', '', '')] },
];

export const PLANS = {
  off: { name: 'Verletzt: normal planen', sub: '7 Einheiten pro Woche', days: OFF },
  sai: { name: 'Plus Kampfsport', sub: '3 Einheiten, 4. optional', days: SAI },
};
