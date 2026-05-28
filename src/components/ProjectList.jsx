import ProjectCard from './ProjectCard'

export default function ProjectList({ projects, onOpen, onAnalyze, onDelete, selectedId, onSelect, analyzingIds }) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <svg className="w-16 h-16 mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <p className="text-sm">暂无项目</p>
        <p className="text-xs mt-1">请先添加扫描路径并执行扫描</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {projects.map(project => (
        <ProjectCard
          key={project.id}
          project={project}
          onOpen={onOpen}
          onAnalyze={onAnalyze}
          onDelete={onDelete}
          onSelect={onSelect}
          isSelected={selectedId === project.id}
          isAnalyzing={analyzingIds.has(project.id)}
        />
      ))}
    </div>
  )
}
