export const formatDatum = () => new Date().toLocaleDateString('de-DE');

export const formatUhrzeit = () => new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

export const formatDatumUhrzeit = () => ({
  datum: formatDatum(),
  uhrzeit: formatUhrzeit(),
});
