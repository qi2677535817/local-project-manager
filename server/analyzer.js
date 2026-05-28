import fs from 'fs/promises'
import path from 'path'
import OpenAI from 'openai'

const SYSTEM_PROMPT = `你是项目分析助手。根据用户提供的项目信息，直接返回一个 JSON 对象，不要返回任何其他文字、解释或 markdown 格式。

返回格式（严格 JSON）：
{"description":"一句话描述","businessType":"业务分类","techStack":["技术1","技术2"],"tags":["标签1","标签2"]}

字段说明：
- description：中文，简洁描述项目功能
- businessType：单个分类，如 电商/社交/管理后台/工具类/游戏/教育/金融/医疗/内容管理/数据平台/基础设施
- techStack：主要框架、语言、数据库
- tags：2-5个特征标签，如 全栈/SSR/微服务/移动端`

async function readProjectContext(projectPath) {
  const parts = []

  // Read README
  for (const name of ['README.md', 'readme.md', 'README.MD', 'README']) {
    try {
      const content = await fs.readFile(path.join(projectPath, name), 'utf-8')
      parts.push(`## README\n${content.slice(0, 3000)}`)
      break
    } catch { /* no readme */ }
  }

  // Read package.json
  try {
    const pkg = await fs.readFile(path.join(projectPath, 'package.json'), 'utf-8')
    const parsed = JSON.parse(pkg)
    parts.push(`## package.json\n${JSON.stringify({ name: parsed.name, description: parsed.description, dependencies: parsed.dependencies }, null, 2)}`)
  } catch { /* no package.json */ }

  // Read pom.xml (first 1000 chars)
  try {
    const pom = await fs.readFile(path.join(projectPath, 'pom.xml'), 'utf-8')
    parts.push(`## pom.xml\n${pom.slice(0, 1500)}`)
  } catch { /* no pom */ }

  // Read pyproject.toml or requirements.txt
  for (const name of ['pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'build.gradle']) {
    try {
      const content = await fs.readFile(path.join(projectPath, name), 'utf-8')
      parts.push(`## ${name}\n${content.slice(0, 1500)}`)
      break
    } catch { /* skip */ }
  }

  // Directory structure (top level only)
  try {
    const entries = await fs.readdir(projectPath, { withFileTypes: true })
    const dirs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules').map(e => e.name + '/')
    const files = entries.filter(e => !e.isDirectory()).map(e => e.name)
    parts.push(`## 目录结构\n目录: ${dirs.join(', ')}\n文件: ${files.join(', ')}`)
  } catch { /* skip */ }

  return parts.join('\n\n') || '无法读取项目信息'
}

export async function analyzeProject(project, aiConfig) {
  if (!aiConfig.apiKey) {
    throw new Error('请先配置 AI API Key')
  }

  const context = await readProjectContext(project.path)

  const client = new OpenAI({
    apiKey: aiConfig.apiKey,
    baseURL: aiConfig.baseUrl
  })

  let response
  try {
    response = await client.chat.completions.create({
      model: aiConfig.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `请分析以下项目：\n\n项目名称：${project.name}\n项目路径：${project.path}\n\n${context}` }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })
  } catch (err) {
    const detail = err.status
      ? `HTTP ${err.status}: ${err.message}`
      : err.message || '未知错误'
    throw new Error(`API 请求失败: ${detail}`)
  }

  const msg = response.choices?.[0]?.message
  // Some models (e.g. mimo) put reasoning in reasoning_content and result in content
  // If content is empty, try reasoning_content as fallback
  const text = msg?.content?.trim() || msg?.reasoning_content?.trim() || ''
  console.log(`[AI] ${project.name} -> model: ${aiConfig.model}, content length: ${msg?.content?.length || 0}, reasoning length: ${msg?.reasoning_content?.length || 0}`)

  if (!text) {
    const raw = JSON.stringify(response.choices?.[0], null, 2)
    throw new Error(`模型返回内容为空，原始响应: ${raw?.slice(0, 500) || '无'}`)
  }

  // Try multiple strategies to extract JSON
  let jsonStr = null

  // 1. Try ```json ... ``` code block
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (codeBlock) jsonStr = codeBlock[1].trim()

  // 2. Try raw JSON object
  if (!jsonStr) {
    const raw = text.match(/\{[\s\S]*\}/)
    if (raw) jsonStr = raw[0]
  }

  if (!jsonStr) throw new Error(`AI 返回格式异常，原始响应：${text.slice(0, 500)}`)

  let result
  try {
    result = JSON.parse(jsonStr)
  } catch (e) {
    throw new Error(`JSON 解析失败：${e.message}，原始内容：${jsonStr.slice(0, 300)}`)
  }

  return {
    description: result.description || '',
    businessType: result.businessType || '',
    techStack: Array.isArray(result.techStack) ? result.techStack : [],
    tags: Array.isArray(result.tags) ? result.tags : []
  }
}

export async function analyzeBatch(projects, aiConfig, onResult, concurrency = 5) {
  const results = []
  let index = 0

  async function worker() {
    while (index < projects.length) {
      const i = index++
      const project = projects[i]
      try {
        const analysis = await analyzeProject(project, aiConfig)
        const entry = { id: project.id, success: true, analysis }
        results.push(entry)
        if (onResult) onResult(entry)
      } catch (err) {
        const entry = { id: project.id, success: false, error: err.message }
        results.push(entry)
        if (onResult) onResult(entry)
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, projects.length) }, () => worker())
  await Promise.all(workers)
  return results
}
