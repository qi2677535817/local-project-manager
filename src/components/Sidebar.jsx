import { useState, useMemo } from 'react'

export default function Sidebar({ projects, scanPaths, aiConfig, onScan, onAnalyzeAll, onUpdateScanPaths, onUpdateAiConfig, activeFilter, onFilterChange, loading }) {
  const [showPathModal, setShowPathModal] = useState(false)
  const [showAiModal, setShowAiModal] = useState(false)
  const [pickingFolder, setPickingFolder] = useState(false)

  const businessTypes = useMemo(() => {
    const map = {}
    projects.forEach(p => { if (p.businessType) map[p.businessType] = (map[p.businessType] || 0) + 1 })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [projects])

  const techStacks = useMemo(() => {
    const map = {}
    projects.forEach(p => p.techStack.forEach(t => { map[t] = (map[t] || 0) + 1 }))
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [projects])

  const handlePickFolder = async () => {
    setPickingFolder(true)
    try {
      const res = await fetch('/api/pick-folder', { method: 'POST' })
      const data = await res.json()
      if (!data.cancelled && data.path) {
        if (scanPaths.includes(data.path)) return
        await onUpdateScanPaths([...scanPaths, data.path])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setPickingFolder(false)
    }
  }

  const handleRemovePath = async (idx) => {
    const updated = scanPaths.filter((_, i) => i !== idx)
    await onUpdateScanPaths(updated)
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-700/50">
        <h1 className="text-lg font-bold text-gray-100 flex items-center gap-2">
          <svg className="w-5 h-5 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          项目管理
        </h1>
        <p className="text-xs text-gray-500 mt-1">共 {projects.length} 个项目</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Actions */}
        <div className="p-4 space-y-2">
          <button
            onClick={onScan}
            disabled={loading || scanPaths.length === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm rounded-lg transition-colors"
          >
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {loading ? '扫描中...' : '扫描所有路径'}
          </button>
          <button
            onClick={onAnalyzeAll}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-sm rounded-lg transition-colors border border-emerald-600/30"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            AI 批量分析
          </button>
        </div>

        {/* Filter: All */}
        <div className="px-4 mb-2">
          <button
            onClick={() => onFilterChange({})}
            className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${
              !activeFilter.businessType && !activeFilter.techStack
                ? 'bg-primary-500/15 text-primary-400'
                : 'text-gray-400 hover:bg-dark-700'
            }`}
          >
            全部项目
          </button>
        </div>

        {/* Business Types */}
        {businessTypes.length > 0 && (
          <div className="px-4 mb-4">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2 px-1">业务分类</h3>
            <div className="space-y-0.5">
              {businessTypes.map(([type, count]) => (
                <button
                  key={type}
                  onClick={() => onFilterChange({ businessType: type })}
                  className={`w-full flex items-center justify-between text-sm px-3 py-1.5 rounded-lg transition-colors ${
                    activeFilter.businessType === type
                      ? 'bg-primary-500/15 text-primary-400'
                      : 'text-gray-400 hover:bg-dark-700'
                  }`}
                >
                  <span className="truncate">{type}</span>
                  <span className="text-xs text-gray-600 ml-2">{count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tech Stacks */}
        {techStacks.length > 0 && (
          <div className="px-4 mb-4">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2 px-1">技术栈</h3>
            <div className="space-y-0.5">
              {techStacks.slice(0, 15).map(([tech, count]) => (
                <button
                  key={tech}
                  onClick={() => onFilterChange({ techStack: tech })}
                  className={`w-full flex items-center justify-between text-sm px-3 py-1.5 rounded-lg transition-colors ${
                    activeFilter.techStack === tech
                      ? 'bg-primary-500/15 text-primary-400'
                      : 'text-gray-400 hover:bg-dark-700'
                  }`}
                >
                  <span className="truncate">{tech}</span>
                  <span className="text-xs text-gray-600 ml-2">{count}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom buttons */}
      <div className="p-4 border-t border-gray-700/50 space-y-2">
        <button
          onClick={() => setShowPathModal(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs text-gray-400 hover:text-gray-200 hover:bg-dark-700 rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          管理扫描路径
        </button>
        <button
          onClick={() => setShowAiModal(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs text-gray-400 hover:text-gray-200 hover:bg-dark-700 rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          AI 模型设置
        </button>
      </div>

      {/* Scan Paths Modal */}
      {showPathModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowPathModal(false)}>
          <div className="bg-dark-800 rounded-xl border border-gray-700 p-6 w-[520px] max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-100 mb-1">管理扫描路径</h3>
            <p className="text-xs text-gray-500 mb-4">添加存放项目的根目录，扫描时将自动发现子目录中的项目</p>
            <button
              onClick={handlePickFolder}
              disabled={pickingFolder}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm rounded-lg transition-colors mb-4"
            >
              {pickingFolder ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
                </svg>
              )}
              {pickingFolder ? '等待选择...' : '选择文件夹'}
            </button>
            <div className="space-y-2">
              {scanPaths.map((p, i) => (
                <div key={i} className="flex items-center justify-between bg-dark-900 rounded-lg px-3 py-2.5 group">
                  <div className="flex items-center gap-2 min-w-0">
                    <svg className="w-4 h-4 text-primary-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                    </svg>
                    <span className="text-sm text-gray-300 font-mono truncate">{p}</span>
                  </div>
                  <button onClick={() => handleRemovePath(i)} className="text-gray-600 hover:text-red-400 ml-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
              {scanPaths.length === 0 && (
                <div className="flex flex-col items-center py-6 text-gray-500">
                  <svg className="w-10 h-10 mb-2 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                  <p className="text-sm">暂无扫描路径</p>
                  <p className="text-xs mt-1">点击上方按钮选择文件夹</p>
                </div>
              )}
            </div>
            <button onClick={() => setShowPathModal(false)} className="w-full mt-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm rounded-lg transition-colors">关闭</button>
          </div>
        </div>
      )}

      {/* AI Config Modal */}
      {showAiModal && (
        <AiConfigModal
          config={aiConfig}
          onSave={async (config) => { await onUpdateAiConfig(config); setShowAiModal(false) }}
          onClose={() => setShowAiModal(false)}
        />
      )}
    </div>
  )
}

function AiConfigModal({ config, onSave, onClose }) {
  const [form, setForm] = useState({
    apiKey: '',
    baseUrl: config?.baseUrl || 'https://api.anthropic.com/v1',
    model: config?.model || 'claude-sonnet-4-20250514'
  })
  const [testState, setTestState] = useState({ loading: false, result: null })

  const handleTest = async () => {
    const payload = { ...form }
    if (!payload.apiKey && config?.apiKey === '***已配置***') {
      setTestState({ loading: false, result: { success: false, error: '请输入 API Key 进行测试' } })
      return
    }
    setTestState({ loading: true, result: null })
    try {
      const res = await fetch('/api/ai-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      setTestState({ loading: false, result: data })
    } catch (err) {
      setTestState({ loading: false, result: { success: false, error: err.message } })
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-dark-800 rounded-xl border border-gray-700 p-6 w-[480px]" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-100 mb-4">AI 模型设置</h3>
        <p className="text-xs text-gray-500 mb-4">支持 OpenAI 兼容格式的任意第三方大模型 API（如 Claude、GPT、DeepSeek、通义千问等）</p>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-400 mb-1 block">API Key</label>
            <input
              type="password"
              value={form.apiKey}
              onChange={e => setForm({ ...form, apiKey: e.target.value })}
              placeholder={config?.apiKey === '***已配置***' ? '已配置，留空则不修改' : '输入 API Key'}
              className="w-full px-3 py-2 bg-dark-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-primary-500"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Base URL</label>
            <input
              type="text"
              value={form.baseUrl}
              onChange={e => setForm({ ...form, baseUrl: e.target.value })}
              placeholder="https://api.anthropic.com/v1"
              className="w-full px-3 py-2 bg-dark-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-primary-500"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">模型名称</label>
            <input
              type="text"
              value={form.model}
              onChange={e => setForm({ ...form, model: e.target.value })}
              placeholder="claude-sonnet-4-20250514"
              className="w-full px-3 py-2 bg-dark-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-primary-500"
            />
          </div>
          <div className="bg-dark-900 rounded-lg p-3 text-xs text-gray-500 space-y-1">
            <p>常用 Base URL 示例：</p>
            <p className="font-mono">Claude: https://api.anthropic.com/v1</p>
            <p className="font-mono">OpenAI: https://api.openai.com/v1</p>
            <p className="font-mono">DeepSeek: https://api.deepseek.com/v1</p>
          </div>

          {/* Test Connection */}
          <div>
            <button
              onClick={handleTest}
              disabled={testState.loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 text-sm rounded-lg transition-colors border border-amber-600/30 disabled:opacity-50"
            >
              {testState.loading ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              )}
              {testState.loading ? '测试中...' : '测试连通性'}
            </button>

            {testState.result && (
              <div className={`mt-2 px-3 py-2.5 rounded-lg text-xs ${
                testState.result.success
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                  : 'bg-red-500/10 border border-red-500/30 text-red-400'
              }`}>
                {testState.result.success ? (
                  <div>
                    <p className="font-medium mb-1">连接成功</p>
                    <p className="opacity-75">模型回复：{testState.result.reply}</p>
                  </div>
                ) : (
                  <div>
                    <p className="font-medium mb-1">连接失败</p>
                    <p className="opacity-75 break-all">{testState.result.error}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm rounded-lg transition-colors">取消</button>
          <button onClick={() => onSave(form)} className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm rounded-lg transition-colors">保存</button>
        </div>
      </div>
    </div>
  )
}
