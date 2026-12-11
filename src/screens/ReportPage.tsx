import { useEffect, useState } from 'react';
import { flushPlays, playsToCsv, readPlays, REPORT_URL, type PlayRecord } from '../lib/report';

/**
 * Hidden page: open the app with ?report=1. Shows the games saved on THIS device (newest first),
 * whether each one has reached the Google Sheet, and downloads them as CSV for Excel.
 */
export function ReportPage() {
  const [plays, setPlays] = useState<PlayRecord[]>(readPlays);
  const [busy, setBusy] = useState(false);
  const refresh = () => setPlays(readPlays());

  useEffect(() => {
    const onStorage = () => refresh();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const pending = plays.filter((p) => !p.sent).length;

  const sendNow = async () => {
    setBusy(true);
    await flushPlays();
    refresh();
    setBusy(false);
  };

  const download = () => {
    const blob = new Blob([playsToCsv(plays)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `build-a-bowl-games-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const rows = [...plays].reverse();

  return (
    <div className="report-page">
      <h1>Build A Bowl: games on this device</h1>
      <p className="report-summary">
        <strong>{plays.length}</strong> games saved here ·{' '}
        {!REPORT_URL ? (
          <span className="report-warn">Google Sheet not connected yet (REPORT_URL is empty), so games are only saved here.</span>
        ) : pending ? (
          <span className="report-warn">{pending} not yet in the Google Sheet (sent automatically when online).</span>
        ) : (
          <span className="report-ok">all in the Google Sheet.</span>
        )}
      </p>
      <div className="report-actions">
        <button onClick={download} disabled={!plays.length}>Download CSV (Excel)</button>
        {REPORT_URL && pending > 0 && (
          <button onClick={sendNow} disabled={busy}>{busy ? 'Sending…' : 'Send to Google Sheet now'}</button>
        )}
        <a href="./">Back to the game</a>
      </div>

      {rows.length ? (
        <div className="report-table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                <th>Date &amp; time</th><th>Device</th><th>Pet name</th><th>Pet type</th><th>Breed</th>
                <th>Ingredients</th><th>Guess</th><th>Score</th><th>Missing nutrients</th><th>In sheet</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{new Date(p.time).toLocaleString()}</td>
                  <td>{p.device}</td>
                  <td>{p.petName}</td>
                  <td>{p.pet}</td>
                  <td>{p.breed}</td>
                  <td>{[p.ingredient1, p.ingredient2].filter(Boolean).join(' + ')}</td>
                  <td>{p.guess}</td>
                  <td>{p.met} / {p.required} ({Math.round(p.scorePct * 100)}%)</td>
                  <td className="report-missing">{p.missing.join(', ')}</td>
                  <td>{p.sent ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No games played on this device yet.</p>
      )}
    </div>
  );
}
