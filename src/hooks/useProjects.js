import { useState, useEffect, useCallback } from 'react'

const API = '/api'

export function useProjects() {
  const [allProjects, setAllProjects] = useState([])
  const [projects, setProjects] = useState([])
  const [scanPaths, setScanPaths] = useState([])
  const [aiConfig, setAiConfigState] = useState({ apiKey: '', baseUrl: '', model: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchProjects = useCallback(async (filters = {}) => {
    setLoading(true)
    setError(null)
    try {
      const hasFilter = filters.search || filters.businessType || filters.techStack
      const params = new URLSearchParams()
      if (filters.search) params.set('search', filters.search)
      if (filters.businessType) params.set('businessType', filters.businessType)
      if (filters.techStack) params.set('techStack', filters.techStack)
      const res = await fetch(`${API}/projects?${params}`)
      const data = await res.json()
      setProjects(data.projects || [])
      if (!hasFilter) setAllProjects(data.projects || [])
      setScanPaths(data.scanPaths || [])
      setAiConfigState(data.aiConfig || {})
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const scan = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/scan`, { method: 'POST' })
      const data = await res.json()
      await fetchProjects()
      return data
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const analyzeOne = async (id) => {
    const res = await fetch(`${API}/analyze/${id}`, { method: 'POST' })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error)
    }
    const updated = await res.json()
    setAllProjects(prev => prev.map(p => p.id === id ? updated : p))
    setProjects(prev => prev.map(p => p.id === id ? updated : p))
    return updated
  }

  const analyzeAll = async (onProgress) => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/analyze-batch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let finalResult = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() // keep incomplete line in buffer
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const event = JSON.parse(line.slice(6))
              if (event.type === 'result' && onProgress) {
                onProgress(event)
              } else if (event.type === 'done') {
                finalResult = event
              }
            } catch { /* ignore parse errors */ }
          }
        }
      }
      await fetchProjects()
      return finalResult
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const openFolder = async (projectPath) => {
    await fetch(`${API}/open-folder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectPath })
    })
  }

  const updateScanPaths = async (paths) => {
    const res = await fetch(`${API}/scan-paths`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths })
    })
    const updated = await res.json()
    setScanPaths(updated)
    return updated
  }

  const updateAiConfig = async (config) => {
    const res = await fetch(`${API}/ai-config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    })
    const updated = await res.json()
    setAiConfigState(updated)
    return updated
  }

  const deleteProject = async (id) => {
    await fetch(`${API}/projects/${id}`, { method: 'DELETE' })
    setAllProjects(prev => prev.filter(p => p.id !== id))
    setProjects(prev => prev.filter(p => p.id !== id))
  }

  useEffect(() => { fetchProjects() }, [fetchProjects])

  return {
    projects, allProjects, scanPaths, aiConfig, loading, error,
    fetchProjects, scan, analyzeOne, analyzeAll, openFolder,
    updateScanPaths, updateAiConfig, deleteProject
  }
}
