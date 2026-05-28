import express from 'express'
import { exec } from 'child_process'
import OpenAI from 'openai'
import * as store from './store.js'
import { analyzeProject, analyzeBatch } from './analyzer.js'

const router = express.Router()

// --- Projects ---
router.get('/projects', async (req, res) => {
  try {
    const data = await store.getProjects({
      search: req.query.search,
      businessType: req.query.businessType,
      techStack: req.query.techStack
    })
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/projects/:id', async (req, res) => {
  try {
    const project = await store.getProject(req.params.id)
    if (!project) return res.status(404).json({ error: '项目不存在' })
    res.json(project)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/projects/:id', async (req, res) => {
  try {
    const project = await store.updateProject(req.params.id, req.body)
    if (!project) return res.status(404).json({ error: '项目不存在' })
    res.json(project)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/projects/:id', async (req, res) => {
  try {
    await store.deleteProject(req.params.id)
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- Scan ---
router.post('/scan', async (req, res) => {
  try {
    const result = await store.scanAll()
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- Scan Paths ---
router.get('/scan-paths', async (req, res) => {
  try {
    const paths = await store.getScanPaths()
    res.json(paths)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/scan-paths', async (req, res) => {
  try {
    const paths = await store.setScanPaths(req.body.paths || [])
    res.json(paths)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- Pick Folder ---
router.post('/pick-folder', (req, res) => {
  const ps = `Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; $f.Description = '选择项目文件夹'; $f.ShowNewFolderButton = $false; if($f.ShowDialog() -eq 'OK'){ [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($f.SelectedPath)) }`
  exec(`powershell -NoProfile -Command "${ps}"`, { timeout: 60000 }, (err, stdout) => {
    const b64 = stdout.trim()
    if (!b64) return res.json({ cancelled: true })
    const path = Buffer.from(b64, 'base64').toString('utf16le')
    res.json({ cancelled: false, path })
  })
})

// --- AI Config ---
router.get('/ai-config', async (req, res) => {
  try {
    const config = await store.getAiConfig()
    // Mask API key in response
    res.json({ ...config, apiKey: config.apiKey ? '***已配置***' : '' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.put('/ai-config', async (req, res) => {
  try {
    const config = await store.setAiConfig(req.body)
    res.json({ ...config, apiKey: config.apiKey ? '***已配置***' : '' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- AI Test Connection ---
router.post('/ai-test', async (req, res) => {
  const { apiKey, baseUrl, model } = req.body
  if (!apiKey || !baseUrl || !model) {
    return res.status(400).json({ success: false, error: '请填写完整的 API Key、Base URL 和模型名称' })
  }

  try {
    const client = new OpenAI({ apiKey, baseURL: baseUrl })
    const response = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: '请回复"连接成功"四个字' }],
      max_tokens: 20
    })
    const reply = response.choices[0]?.message?.content?.trim() || ''
    res.json({ success: true, reply, model })
  } catch (err) {
    const detail = err.status
      ? `HTTP ${err.status}: ${err.message}`
      : err.message || '未知错误'
    res.json({ success: false, error: detail })
  }
})

// --- AI Analysis ---
router.post('/analyze/:id', async (req, res) => {
  try {
    const project = await store.getProject(req.params.id)
    if (!project) return res.status(404).json({ error: '项目不存在' })

    const aiConfig = await store.getAiConfig()
    const analysis = await analyzeProject(project, aiConfig)
    const updated = await store.updateProject(project.id, { ...analysis, aiAnalyzed: true })
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/analyze-batch', async (req, res) => {
  try {
    const data = await store.getProjects()
    const unanalyzed = data.projects.filter(p => !p.aiAnalyzed)
    if (unanalyzed.length === 0) return res.json({ results: [], message: '所有项目已分析完毕' })

    const aiConfig = await store.getAiConfig()

    // SSE: stream each result as it completes
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    })

    res.write(`data: ${JSON.stringify({ type: 'start', total: unanalyzed.length })}\n\n`)

    const concurrency = parseInt(req.body?.concurrency) || 5
    const results = await analyzeBatch(unanalyzed, aiConfig, async (entry) => {
      if (entry.success) {
        await store.updateProject(entry.id, { ...entry.analysis, aiAnalyzed: true })
      }
      res.write(`data: ${JSON.stringify({ type: 'result', ...entry })}\n\n`)
    }, concurrency)

    res.write(`data: ${JSON.stringify({ type: 'done', total: results.length, success: results.filter(r => r.success).length })}\n\n`)
    res.end()
  } catch (err) {
    // If headers already sent (SSE started), just end the stream
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`)
      res.end()
    } else {
      res.status(500).json({ error: err.message })
    }
  }
})

// --- Open Folder ---
router.post('/open-folder', (req, res) => {
  const { projectPath } = req.body
  if (!projectPath) return res.status(400).json({ error: '缺少路径' })

  const cmd = process.platform === 'win32' ? `explorer "${projectPath}"` : `open "${projectPath}"`
  exec(cmd, (err) => {
    if (err) return res.status(500).json({ error: err.message })
    res.json({ success: true })
  })
})

export default router
