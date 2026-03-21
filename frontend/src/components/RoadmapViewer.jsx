import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function RoadmapViewer({ category }) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!category) return;
    setLoading(true);
    axios.get(`${BACKEND}/roadmap/${encodeURIComponent(category)}`)
      .then(res => {
        setContent(res.data.content);
        setError(null);
      })
      .catch(err => {
        console.error("Failed to fetch roadmap:", err);
        setError("Could not load the detailed guide. It might be missing in our local database.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [category]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-center text-sm shadow-inner">
        {error}
      </div>
    );
  }

  return (
    <div className="roadmap-markdown-container">
      <style>{`
        .roadmap-markdown-container {
          font-family: 'Sora', sans-serif;
          color: rgba(255,255,255,0.85);
          line-height: 1.7;
          font-size: 15px;
          padding: 10px 0 40px;
        }
        .roadmap-markdown-container h1, 
        .roadmap-markdown-container h2, 
        .roadmap-markdown-container h3 {
          color: #fff;
          font-weight: 800;
          margin-top: 2em;
          margin-bottom: 0.75em;
          letter-spacing: -0.02em;
        }
        .roadmap-markdown-container h1 { font-size: 2.2em; line-height: 1.2; background: linear-gradient(to right, #fff, rgba(255,255,255,0.7)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .roadmap-markdown-container h2 { font-size: 1.5em; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.3em; margin-top: 2.5em; color: #a5b4fc; }
        .roadmap-markdown-container h3 { font-size: 1.25em; color: #93c5fd; }
        .roadmap-markdown-container p { margin-bottom: 1.2em; color: rgba(255,255,255,0.75); }
        .roadmap-markdown-container a { color: #60a5fa; text-decoration: none; border-bottom: 1px solid rgba(96,165,250,0.3); transition: all 0.2s; }
        .roadmap-markdown-container a:hover { color: #93c5fd; border-bottom-color: #93c5fd; }
        .roadmap-markdown-container ul, .roadmap-markdown-container ol { margin-bottom: 1.2em; padding-left: 1.5em; color: rgba(255,255,255,0.75); }
        .roadmap-markdown-container li { margin-bottom: 0.5em; }
        .roadmap-markdown-container li::marker { color: #60a5fa; font-weight: bold; }
        .roadmap-markdown-container blockquote { border-left: 4px solid #3b82f6; padding-left: 1em; margin-left: 0; color: rgba(255,255,255,0.6); font-style: italic; background: rgba(59,130,246,0.05); padding: 12px 16px; border-radius: 0 8px 8px 0; }
        .roadmap-markdown-container code { background: rgba(236,72,153,0.15); color: #f472b6; padding: 0.2em 0.4em; border-radius: 4px; font-size: 0.85em; font-family: monospace; }
        .roadmap-markdown-container pre { background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.05); padding: 1em; border-radius: 12px; overflow-x: auto; margin-bottom: 1.2em; }
        .roadmap-markdown-container pre code { background: none; color: #e2e8f0; padding: 0; font-size: 0.9em; }
        .roadmap-markdown-container hr { border: 0; height: 1px; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent); margin: 3em 0; }
        .roadmap-markdown-container table { width: 100%; border-collapse: collapse; margin-bottom: 1.5em; font-size: 0.9em; }
        .roadmap-markdown-container th, .roadmap-markdown-container td { border: 1px solid rgba(255,255,255,0.1); padding: 10px 14px; text-align: left; }
        .roadmap-markdown-container th { background: rgba(255,255,255,0.05); color: #fff; font-weight: 600; }
        .roadmap-markdown-container tr:nth-child(even) { background: rgba(255,255,255,0.02); }
      `}</style>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
