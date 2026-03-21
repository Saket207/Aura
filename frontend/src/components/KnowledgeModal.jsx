import React from 'react';

export default function KnowledgeModal({ isOpen, onClose, data }) {
  if (!isOpen || !data) return null;

  const skillName = data.skill || data.matched_skill || data.query || "Unknown Skill";
  const desc = data.description || "Learn the fundamentals, core concepts, and best practices for this skill through the resources below.";
  const resources = data.resources || {};
  
  const officialDocs = resources.official_docs || [];
  const videos = resources.videos || [];
  const courses = resources.courses || [];
  const articles = resources.articles || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#1a1c2e] border border-white/10 rounded-3xl shadow-2xl p-8 scrollbar-hide text-white"
        style={{ fontFamily: "'Sora', sans-serif" }}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/10 transition-colors text-white/50 hover:text-white"
          title="Close"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="animate-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <h2 className="text-4xl font-extrabold mb-4 bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            {skillName}
          </h2>
          
          <p className="text-white/80 leading-relaxed mb-8 text-lg">
            {desc}
          </p>

          {/* Dynamic Resource Sections */}
          <div className="space-y-8">
            
            {officialDocs.length > 0 && (
              <ResourceSection 
                title="Official Documentation" 
                color="blue" 
                items={officialDocs} 
                icon="📘"
                highlight={true}
              />
            )}

            {videos.length > 0 && (
              <ResourceSection 
                title="Videos & Tutorials" 
                color="purple" 
                items={videos} 
                icon="▶️"
              />
            )}

            {courses.length > 0 && (
              <ResourceSection 
                title="Courses & Paths" 
                color="green" 
                items={courses} 
                icon="🎓"
              />
            )}

            {articles.length > 0 && (
              <ResourceSection 
                title="Articles & Guides" 
                color="yellow" 
                items={articles} 
                icon="📄"
              />
            )}

            {/* Empty State / Fallback */}
            <div className="pt-8 mt-4 border-t border-white/10">
                <h4 className="text-sm font-bold text-white/50 uppercase tracking-wider mb-4 text-center">Continue Exploring</h4>
                <div className="flex flex-wrap gap-4 justify-center">
                  <a 
                    href={`https://roadmap.sh/${skillName.toLowerCase().replace(/\s+/g, '-')}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-full font-bold transition-all no-underline backdrop-blur-md"
                  >
                     Search on Roadmap.sh ↗
                  </a>
                  <a 
                    href={`https://www.google.com/search?q=${encodeURIComponent(skillName + ' official documentation tutorial course')}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-100 rounded-full font-bold transition-all no-underline backdrop-blur-md"
                  >
                     Search on Google 🔍
                  </a>
                </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

function ResourceSection({ title, items, color, icon, highlight }) {
  const colorMap = {
    blue: "bg-blue-500/20 border-blue-500/30 text-blue-400 group-hover:text-blue-300",
    purple: "bg-purple-500/20 border-purple-500/30 text-purple-400 group-hover:text-purple-300",
    green: "bg-green-500/20 border-green-500/30 text-green-400 group-hover:text-green-300",
    yellow: "bg-yellow-500/20 border-yellow-500/30 text-yellow-400 group-hover:text-yellow-300"
  };
  
  const bgColors = {
    blue: "from-blue-500/30",
    purple: "from-purple-500/30",
    green: "from-green-500/30",
    yellow: "from-yellow-500/30",
  };

  return (
    <div className={`p-5 rounded-2xl border ${highlight ? 'bg-white/5 border-white/20 shadow-lg' : 'bg-transparent border-white/5'}`}>
      <div className="flex items-center gap-3 mb-4">
        <span className={`px-3 py-1 ${colorMap[color].split(' ')[0]} border ${colorMap[color].split(' ')[1]} ${colorMap[color].split(' ')[2]} text-xs font-bold rounded-full flex items-center gap-2 shadow-sm`}>
          {icon} {title}
        </span>
        <div className={`h-px flex-1 bg-gradient-to-r ${bgColors[color]} to-transparent opacity-50`} />
      </div>

      <div className="space-y-3 pl-2">
        {items.map((res, idx) => (
          <a 
            key={idx}
            href={res.url} 
            target="_blank" 
            rel="noreferrer" 
            className="group flex flex-col gap-1 p-3 rounded-xl hover:bg-white/5 transition-all duration-200 no-underline border border-transparent hover:border-white/10"
          >
            <span className="text-white/90 group-hover:text-white transition-colors font-medium">
              {res.title}
            </span>
            <span className="text-white/30 text-xs truncate max-w-lg">
              {res.url}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
