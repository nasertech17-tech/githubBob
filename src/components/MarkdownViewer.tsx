import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export const MarkdownViewer: React.FC<{ content: string }> = ({ content }) => {
  return (
    <div className="prose prose-invert max-w-none text-slate-300 text-[15px] leading-7 space-y-4">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-2xl font-bold text-white pb-2 border-b border-slate-800 tracking-tight">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-lg font-semibold text-white pt-3 pb-1 border-b border-slate-800/70">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-semibold text-slate-100 pt-2">{children}</h3>
          ),
          p: ({ children }) => <p className="text-slate-300 leading-7">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc ps-5 space-y-1.5 text-slate-300">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ps-5 space-y-1.5 text-slate-300">{children}</ol>
          ),
          code: ({ className, children }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <pre dir="ltr" className="bg-[#090b10] border border-slate-800 rounded-lg p-4 overflow-x-auto text-[13px] font-mono text-slate-200">
                  <code>{children}</code>
                </pre>
              );
            }
            return (
              <code
                dir="ltr"
                style={{ unicodeBidi: 'isolate' }}
                className="bg-slate-800/80 text-blue-300 px-1.5 py-0.5 rounded text-[13px] font-mono"
              >
                {children}
              </code>
            );
          },
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="ps-4 border-s-2 border-slate-700 text-slate-400 italic">
              {children}
            </blockquote>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
