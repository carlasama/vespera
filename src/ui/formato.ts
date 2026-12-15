const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** "06:00" → "6h00" */
export function hora(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h)}h${m}`;
}

/** "Terça · 21h40" */
export function quando(d: Date): string {
  const hh = `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`;
  return `${DIAS[d.getDay()]} · ${hh}`;
}
