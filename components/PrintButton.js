'use client';
// opens the browser print window -> choose "Save as PDF"
export default function PrintButton({ label = 'Export PDF' }) {
  return (
    <button className="btn no-print" onClick={() => window.print()}>{label}</button>
  );
}
