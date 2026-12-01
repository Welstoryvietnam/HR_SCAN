import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={i} className="italic">{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const SimpleMarkdown: React.FC<{ children: string }> = ({ children }) => {
  const lines = String(children || '').split('\n');
  const elements: React.ReactNode[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx];
    const trimmed = line.trim();

    if (!trimmed) {
      idx++;
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      elements.push(<hr key={idx} className="my-3 border-slate-200" />);
      idx++;
      continue;
    }

    if (trimmed.startsWith('|') && idx + 1 < lines.length && lines[idx + 1].trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (idx < lines.length && lines[idx].trim().startsWith('|')) {
        tableLines.push(lines[idx].trim());
        idx++;
      }
      const parseRow = (row: string) =>
        row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const headers = parseRow(tableLines[0]);
      const bodyRows = tableLines.slice(2).map(parseRow);
      elements.push(
        <div key={`tbl-${idx}`} className="overflow-x-auto my-2 rounded-lg border border-slate-200">
          <table className="min-w-full text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {headers.map((h, ci) => (
                  <th key={ci} className="px-2.5 py-1.5 text-left font-bold text-slate-700 whitespace-nowrap">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bodyRows.map((row, ri) => (
                <tr key={ri} className="hover:bg-slate-50/70">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 text-slate-700">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('#### ')) {
      elements.push(<h4 key={idx} className="text-xs font-bold text-slate-800 mt-3 mb-1">{renderInline(trimmed.slice(5))}</h4>);
      idx++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      elements.push(<h3 key={idx} className="text-sm font-bold text-slate-900 mt-3 mb-1.5">{renderInline(trimmed.slice(4))}</h3>);
      idx++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(<h2 key={idx} className="text-base font-bold text-slate-900 mt-3 mb-1.5">{renderInline(trimmed.slice(3))}</h2>);
      idx++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(<h1 key={idx} className="text-base font-extrabold text-slate-900 mt-2 mb-2">{renderInline(trimmed.slice(2))}</h1>);
      idx++;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote key={idx} className="border-l-4 border-blue-400 bg-blue-50/60 px-3 py-2 my-2 rounded-r-lg text-xs text-slate-700">
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      idx++;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (idx < lines.length && /^[-*•]\s+/.test(lines[idx].trim())) {
        items.push(lines[idx].trim().replace(/^[-*•]\s+/, ''));
        idx++;
      }
      elements.push(
        <ul key={`ul-${idx}`} className="list-disc pl-5 my-1.5 space-y-1 text-xs leading-relaxed">
          {items.map((item, ii) => <li key={ii}>{renderInline(item)}</li>)}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (idx < lines.length && /^\d+\.\s+/.test(lines[idx].trim())) {
        items.push(lines[idx].trim().replace(/^\d+\.\s+/, ''));
        idx++;
      }
      elements.push(
        <ol key={`ol-${idx}`} className="list-decimal pl-5 my-1.5 space-y-1 text-xs leading-relaxed">
          {items.map((item, ii) => <li key={ii}>{renderInline(item)}</li>)}
        </ol>
      );
      continue;
    }

    elements.push(<p key={idx} className="text-xs leading-relaxed my-1">{renderInline(trimmed)}</p>);
    idx++;
  }

  return <div className="space-y-1">{elements}</div>;
};
