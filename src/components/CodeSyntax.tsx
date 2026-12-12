import React from 'react';

interface Props {
  code: string;
  language: string;
  showLineNumbers?: boolean;
}

const KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'const', 'let', 'var', 'function', 'return',
  'async', 'await', 'if', 'else', 'for', 'of', 'in', 'while', 'switch', 'case',
  'break', 'continue', 'try', 'catch', 'finally', 'throw', 'new', 'class', 'extends',
  'implements', 'interface', 'type', 'enum', 'public', 'private', 'protected',
  'fn', 'pub', 'struct', 'impl', 'match', 'use', 'mod', 'mut', 'def', 'from',
  'dataclass', 'package', 'func', 'defer', 'select', 'go', 'chan', 'true', 'false', 'null', 'undefined', 'None', 'True', 'False'
]);

function highlightLine(line: string, language: string): React.ReactNode[] {
  if (language === 'markdown') {
    if (line.startsWith('#')) {
      return [<span key="h" className="text-blue-400 font-semibold">{line}</span>];
    }
    if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
      return [<span key="l" className="text-slate-200">{line}</span>];
    }
  }

  const trimmed = line.trim();
  if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('/*')) {
    return [<span key="c" className="text-slate-500 italic">{line}</span>];
  }

  // Split preserving strings, words, numbers, and symbols
  const tokenRegex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|\/\/.*$)/g;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(line.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('//')) {
      nodes.push(<span key={key++} className="text-slate-500 italic">{token}</span>);
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
      nodes.push(<span key={key++} className="text-emerald-400">{token}</span>);
    } else if (/^\d/.test(token)) {
      nodes.push(<span key={key++} className="text-amber-300">{token}</span>);
    } else if (KEYWORDS.has(token)) {
      nodes.push(<span key={key++} className="text-blue-400 font-medium">{token}</span>);
    } else if (/^[A-Z]/.test(token)) {
      nodes.push(<span key={key++} className="text-sky-300">{token}</span>);
    } else {
      nodes.push(token);
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < line.length) {
    nodes.push(line.slice(lastIdx));
  }
  return nodes.length ? nodes : [' '];
}

export const CodeSyntax: React.FC<Props> = ({
  code,
  language,
  showLineNumbers = true,
}) => {
  const lines = code.split('\n');

  return (
    <div dir="ltr" className="overflow-x-auto bg-[#090b10] font-mono text-[13px] leading-6 text-slate-200">
      <table className="w-full border-collapse">
        <tbody>
          {lines.map((line, idx) => (
            <tr key={idx} className="hover:bg-slate-800/30">
              {showLineNumbers && (
                <td className="select-none text-right pe-4 ps-4 py-0.5 text-slate-600 w-12 tabular-nums align-top border-e border-slate-800/50">
                  {idx + 1}
                </td>
              )}
              <td className="ps-4 pe-4 py-0.5 whitespace-pre align-top">
                {highlightLine(line, language)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
