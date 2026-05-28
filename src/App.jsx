import { useState, useCallback } from 'react'
import { useProjects } from './hooks/useProjects'
import Sidebar from './components/Sidebar'
import SearchBar from './components/SearchBar'
import ProjectList from './components/ProjectList'
import ProjectDetail from './components/ProjectDetail'

export default function App() {
  const {
    projects, allProjects, scanPaths, aiConfig, loading, error,
    fetchProjects, scan, analyzeOne, analyzeAll, openFolder,
    updateScanPaths, updateAiConfig, deleteProject
  } = useProjects()

  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState({})
  const [selectedProject, setSelectedProject] = useState(null)
  const [toast, setToast] = useState(null)
  const [analyzingIds, setAnalyzingIds] = useState(new Set())

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleSearch = useCallback((q) => {
    setSearch(q)
    fetchProjects({ search: q, ...activeFilter })
  }, [activeFilter, fetchProjects])

  const handleFilterChange = useCallback((filter) => {
    setActiveFilter(filter)
    fetchProjects({ search, ...filter })
  }, [search, fetchProjects])

  const handleScan = async () => {
    const result = await scan()
    if (result) showToast(`扫描完成：发现 ${result.total} 个项目，新增 ${result.newAdded} 个`)
  }

  const handleAnalyze = async (id) => {
    setAnalyzingIds(prev => new Set(prev).add(id))
    try {
      await analyzeOne(id)
      showToast('AI 分析完成')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setAnalyzingIds(prev => { const s = new Set(prev); s.delete(id); return s })
    }
  }

  const handleAnalyzeAll = async () => {
    const unanalyzed = allProjects.filter(p => !p.aiAnalyzed).map(p => p.id)
    setAnalyzingIds(new Set(unanalyzed))
    try {
      const result = await analyzeAll((event) => {
        // Real-time: remove each completed project from analyzing set
        setAnalyzingIds(prev => { const s = new Set(prev); s.delete(event.id); return s })
        // Update project in local state immediately
        if (event.success) {
          setAllProjects(prev => prev.map(p => p.id === event.id ? { ...p, ...event.analysis, aiAnalyzed: true } : p))
          setProjects(prev => prev.map(p => p.id === event.id ? { ...p, ...event.analysis, aiAnalyzed: true } : p))
        }
      })
      if (result) {
        showToast(`批量分析完成：成功 ${result.success} / ${result.total}`)
      }
    } finally {
      setAnalyzingIds(new Set())
    }
  }

  return (
    <div className="h-screen flex bg-dark-900">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 bg-dark-800 border-r border-gray-700/50 overflow-hidden">
        <Sidebar
          projects={allProjects}
          scanPaths={scanPaths}
          aiConfig={aiConfig}
          onScan={handleScan}
          onAnalyzeAll={handleAnalyzeAll}
          onUpdateScanPaths={updateScanPaths}
          onUpdateAiConfig={updateAiConfig}
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
          loading={loading}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-gray-700/50">
          <div className="flex-1">
            <SearchBar onSearch={handleSearch} />
          </div>
          <div className="text-xs text-gray-500">
            {loading ? '加载中...' : `${projects.length} 个项目`}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Project List */}
          <div className="flex-1 overflow-y-auto p-6">
            {error && (
              <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
                {error}
              </div>
            )}
            <ProjectList
              projects={projects}
              onOpen={openFolder}
              onAnalyze={handleAnalyze}
              onDelete={deleteProject}
              selectedId={selectedProject?.id}
              onSelect={setSelectedProject}
              analyzingIds={analyzingIds}
            />
          </div>

          {/* Detail Panel */}
          {selectedProject && (
            <div className="w-80 flex-shrink-0 bg-dark-800 border-l border-gray-700/50">
              <ProjectDetail
                project={projects.find(p => p.id === selectedProject.id)}
                onOpen={openFolder}
                onAnalyze={handleAnalyze}
                onClose={() => setSelectedProject(null)}
                isAnalyzing={analyzingIds.has(selectedProject.id)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 px-5 py-3 rounded-lg text-sm shadow-lg transition-all ${
          toast.type === 'error'
            ? 'bg-red-500/90 text-white'
            : 'bg-emerald-500/90 text-white'
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
