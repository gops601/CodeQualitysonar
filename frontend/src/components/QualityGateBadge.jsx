export default function QualityGateBadge({ gate }) {
  if (!gate || gate === 'NONE') return <span className="badge badge-muted">N/A</span>;
  return gate === 'OK'
    ? <span className="badge badge-green">✓ Passed</span>
    : <span className="badge badge-red">✗ Failed</span>;
}
