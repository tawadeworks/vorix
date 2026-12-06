export default function Stars({ value, size = 14 }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex text-gold" style={{ fontSize: size }} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= full ? '' : 'text-line'}>★</span>)}
    </span>
  );
}
