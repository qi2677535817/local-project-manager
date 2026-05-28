export default function ProjectDetail({ project, onOpen, onAnalyze, onClose, isAnalyzing }) {
  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <svg className="w-12 h-12 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm">选择项目查看详情</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-gray-700/50">
        <h2 className="text-lg font-semibold text-gray-100 truncate">{project.name}</h2>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 p-1">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Analyzing banner */}
        {isAnalyzing && (
          <div className="flex items-center gap-3 px-4 py-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
            <svg className="w-5 h-5 text-emerald-400 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm text-emerald-400">正在分析项目信息...</span>
          </div>
        )}

        {project.description && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">项目描述</h4>
            <p className="text-sm text-gray-300 leading-relaxed">{project.description}</p>
          </div>
        )}

        {project.businessType && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">业务分类</h4>
            <span className="text-sm bg-primary-500/15 text-primary-400 px-3 py-1 rounded-lg">{project.businessType}</span>
          </div>
        )}

        {project.techStack.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">技术栈</h4>
            <div className="flex flex-wrap gap-2">
              {project.techStack.map(tech => (
                <span key={tech} className="text-sm bg-gray-700/50 text-gray-300 px-3 py-1 rounded-lg">{tech}</span>
              ))}
            </div>
          </div>
        )}

        {project.tags.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">标签</h4>
            <div className="flex flex-wrap gap-2">
              {project.tags.map(tag => (
                <span key={tag} className="text-sm bg-amber-500/10 text-amber-400 px-3 py-1 rounded-lg">{tag}</span>
              ))}
            </div>
          </div>
        )}

        <div>
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">路径</h4>
          <p className="text-xs text-gray-400 bg-dark-900 rounded-lg px-3 py-2 font-mono break-all">{project.path}</p>
        </div>

        {project.lastModified && (
          <div>
            <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">最后修改</h4>
            <p className="text-sm text-gray-400">{new Date(project.lastModified).toLocaleString('zh-CN')}</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-700/50 flex gap-2">
        <button
          onClick={() => onOpen(project.path)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
          </svg>
          打开文件夹
        </button>
        <button
          onClick={() => onAnalyze(project.id)}
          disabled={isAnalyzing}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 disabled:bg-emerald-600/10 text-emerald-400 text-sm rounded-lg transition-colors border border-emerald-600/30 disabled:opacity-60"
        >
          {isAnalyzing ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          )}
          {isAnalyzing ? '分析中...' : 'AI 分析'}
        </button>
      </div>
    </div>
  )
}
