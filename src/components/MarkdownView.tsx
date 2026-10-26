import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownViewProps {
  content: string;
}

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content }) => {
  return (
    <div className="markdown-content text-xs sm:text-[14px] leading-relaxed select-text space-y-2 text-zinc-900 dark:text-zinc-100">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ node, ...props }) => (
            <div className="my-2.5 overflow-x-auto rounded-[3px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#121214]">
              <table className="w-full text-left text-xs border-collapse" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="py-1.5 sm:py-2 px-2.5 sm:px-3 border-b border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-bold" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="py-1.5 sm:py-2 px-2.5 sm:px-3 border-b border-zinc-100 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono text-xs" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-zinc-900 dark:text-white" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-inside space-y-1 my-2 text-zinc-900 dark:text-zinc-100" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-inside space-y-1 my-2 text-zinc-900 dark:text-zinc-100" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="text-zinc-900 dark:text-zinc-100" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="my-1.5 text-zinc-900 dark:text-zinc-100 leading-relaxed" {...props} />
          ),
          code: ({ node, ...props }) => (
            <code className="rounded-[2px] bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700" {...props} />
          ),
          pre: ({ node, ...props }) => (
            <pre className="p-3 my-2 rounded-[3px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-x-auto text-xs font-mono text-zinc-900 dark:text-zinc-100" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-2 border-zinc-400 dark:border-zinc-600 pl-3 my-2 text-zinc-600 dark:text-zinc-400 italic" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
