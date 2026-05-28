import fs from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

const DATA_FILE = path.join(process.cwd(), 'data', 'projects.json')

async function readData() {
  const raw = await fs.readFile(DATA_FILE, 'utf-8')
  return JSON.parse(raw)
}

async function writeData(data) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

const PROJECT_MARKERS = {
  'package.json': 'Node.js',
  'pom.xml': 'Java',
  'build.gradle': 'Java',
  'build.gradle.kts': 'Java',
  'requirements.txt': 'Python',
  'pyproject.toml': 'Python',
  'Cargo.toml': 'Rust',
  'go.mod': 'Go',
  'Gemfile': 'Ruby',
  'composer.json': 'PHP',
  'CMakeLists.txt': 'C/C++',
  'Makefile': 'C/C++',
  'pubspec.yaml': 'Flutter/Dart',
  'tsconfig.json': 'TypeScript',
  '.csproj': 'C#',
  'svelte.config.js': 'Svelte',
  'next.config.js': 'Next.js',
  'nuxt.config.js': 'Nuxt.js',
  'vite.config.js': 'Vite',
  'angular.json': 'Angular'
}

async function isProjectDir(dirPath) {
  try {
    const entries = await fs.readdir(dirPath)
    const hasGit = entries.includes('.git')
    const foundTechs = []

    for (const [marker, tech] of Object.entries(PROJECT_MARKERS)) {
      if (entries.includes(marker)) {
        foundTechs.push(tech)
      }
    }

    // Has meaningful content if it has git or known config files
    return { isProject: hasGit || foundTechs.length > 0, foundTechs, entries }
  } catch {
    return { isProject: false, foundTechs: [], entries: [] }
  }
}

async function getDirStats(dirPath) {
  try {
    const stats = await fs.stat(dirPath)
    return { lastModified: stats.mtime.toISOString() }
  } catch {
    return { lastModified: null }
  }
}

export async function scanDirectory(rootPath) {
  const results = []
  try {
    const entries = await fs.readdir(rootPath, { withFileTypes: true })

    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue

      const fullPath = path.join(rootPath, entry.name)
      const { isProject, foundTechs } = await isProjectDir(fullPath)

      if (isProject) {
        const stats = await getDirStats(fullPath)
        results.push({
          id: uuidv4(),
          name: entry.name,
          path: fullPath,
          description: '',
          businessType: '',
          techStack: [...new Set(foundTechs)],
          tags: [],
          lastScanned: new Date().toISOString(),
          lastModified: stats.lastModified,
          aiAnalyzed: false
        })
      } else {
        // Check one level deeper (e.g., root/project-name)
        try {
          const subEntries = await fs.readdir(fullPath, { withFileTypes: true })
          for (const sub of subEntries) {
            if (!sub.isDirectory() || sub.name.startsWith('.') || sub.name === 'node_modules') continue
            const subPath = path.join(fullPath, sub.name)
            const subCheck = await isProjectDir(subPath)
            if (subCheck.isProject) {
              const stats = await getDirStats(subPath)
              results.push({
                id: uuidv4(),
                name: sub.name,
                path: subPath,
                description: '',
                businessType: '',
                techStack: [...new Set(subCheck.foundTechs)],
                tags: [],
                lastScanned: new Date().toISOString(),
                lastModified: stats.lastModified,
                aiAnalyzed: false
              })
            }
          }
        } catch { /* skip */ }
      }
    }
  } catch (err) {
    console.error(`Scan error for ${rootPath}:`, err.message)
  }
  return results
}

export async function scanAll() {
  const data = await readData()
  const existingPaths = new Set(data.projects.map(p => p.path))
  let newCount = 0

  for (const scanPath of data.scanPaths) {
    const found = await scanDirectory(scanPath)
    for (const project of found) {
      if (!existingPaths.has(project.path)) {
        data.projects.push(project)
        newCount++
      }
    }
  }

  await writeData(data)
  return { total: data.projects.length, newAdded: newCount }
}

export async function getProjects(filters = {}) {
  const data = await readData()
  let projects = data.projects

  if (filters.search) {
    const q = filters.search.toLowerCase()
    projects = projects.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.techStack.some(t => t.toLowerCase().includes(q)) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    )
  }
  if (filters.businessType) {
    projects = projects.filter(p => p.businessType === filters.businessType)
  }
  if (filters.techStack) {
    projects = projects.filter(p => p.techStack.includes(filters.techStack))
  }

  return { projects, scanPaths: data.scanPaths, aiConfig: data.aiConfig }
}

export async function getProject(id) {
  const data = await readData()
  return data.projects.find(p => p.id === id) || null
}

export async function updateProject(id, updates) {
  const data = await readData()
  const idx = data.projects.findIndex(p => p.id === id)
  if (idx === -1) return null
  data.projects[idx] = { ...data.projects[idx], ...updates }
  await writeData(data)
  return data.projects[idx]
}

export async function deleteProject(id) {
  const data = await readData()
  data.projects = data.projects.filter(p => p.id !== id)
  await writeData(data)
}

export async function getScanPaths() {
  const data = await readData()
  return data.scanPaths
}

export async function setScanPaths(paths) {
  const data = await readData()
  data.scanPaths = paths
  await writeData(data)
  return data.scanPaths
}

export async function getAiConfig() {
  const data = await readData()
  return data.aiConfig
}

export async function setAiConfig(config) {
  const data = await readData()
  // Don't overwrite existing API key with empty or masked value
  if (!config.apiKey || config.apiKey === '***已配置***') {
    delete config.apiKey
  }
  data.aiConfig = { ...data.aiConfig, ...config }
  await writeData(data)
  return data.aiConfig
}
