const rows = [['S', 40, 27.5, 19.5], ['M', 42, 28.5, 20.5], ['L', 44, 29.5, 21.5], ['XL', 46, 30.5, 22.5], ['XXL', 48, 31.5, 23.5]];

export default function SizeGuide({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div className="card w-full max-w-[460px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <strong className="text-base">Men's T-Shirt Size Chart (Inches)</strong>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <table className="data-table">
          <thead><tr><th>Size</th><th>Chest</th><th>Length</th><th>Shoulder</th></tr></thead>
          <tbody>
            {rows.map(([s, c, l, sh]) => (
              <tr key={s}><td><strong>{s}</strong></td><td>{c}"</td><td>{l}"</td><td>{sh}"</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
