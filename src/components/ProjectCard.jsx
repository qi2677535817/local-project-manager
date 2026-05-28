const Spinner = () => (
  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
)

export default function ProjectCard({ project, onOpen, onAnalyze, onDelete, onSelect, isSelected, isAnalyzing }) {
  return (
    <div
      onClick={() => onSelect(project)}
      className={`relative group bg-dark-800 rounded-xl border transition-all cursor-pointer hover:shadow-lg hover:shadow-primary-500/10 ${
        isSelected ? 'border-primary-500 ring-1 ring-primary-500/30' : 'border-gray-700/50 hover:border-gray-600'
      } ${isAnalyzing ? 'ring-1 ring-emerald-500/30 border-emerald-500/40' : ''}`}
    >
      {/* Analyzing overlay */}
      {isAnalyzing && (
        <div className="absolute inset-0 bg-dark-800/60 rounded-xl flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-2">
            <svg className="w-8 h-8 text-emerald-400 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-xs text-emerald-400">AI 分析中...</span>
          </div>
        </div>
      )}

      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-base font-semibold text-gray-100 truncate pr-2">{project.name}</h3>
          {project.aiAnalyzed ? (
            <span className="flex-shrink-0 text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">AI</span>
          ) : (
            <span className="flex-shrink-0 text-xs bg-gray-600/30 text-gray-500 px-2 py-0.5 rounded-full">未分析</span>
          )}
        </div>

        {project.description ? (
          <p className="text-sm text-gray-400 mb-3 line-clamp-2">{project.description}</p>
        ) : (
          <p className="text-sm text-gray-600 mb-3 italic">暂无描述，可点击 AI 分析自动生成</p>
        )}

        {project.businessType && (
          <span className="inline-block text-xs bg-primary-500/15 text-primary-400 px-2 py-0.5 rounded mb-3">
            {project.businessType}
          </span>
        )}

        <div className="flex flex-wrap gap-1.5 mb-4">
          {project.techStack.map(tech => (
            <span key={tech} className="text-xs bg-gray-700/50 text-gray-300 px-2 py-0.5 rounded-md">{tech}</span>
          ))}
          {project.tags.map(tag => (
            <span key={tag} className="text-xs bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-md">{tag}</span>
          ))}
        </div>

        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={e => { e.stopPropagation(); onOpen(project.path) }}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary-400 transition-colors px-2 py-1 rounded hover:bg-dark-700"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
            </svg>
            打开文件夹
          </button>
          <button
            onClick={e => { e.stopPropagation(); onAnalyze(project.id) }}
            disabled={isAnalyzing}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-emerald-400 transition-colors px-2 py-1 rounded hover:bg-dark-700 disabled:opacity-50"
          >
            {isAnalyzing ? <Spinner /> : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            )}
            {isAnalyzing ? '分析中...' : 'AI 分析'}
          </button>
          <button
            onClick={e => { e.stopPropagation(); onDelete(project.id) }}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-dark-700 ml-auto"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
