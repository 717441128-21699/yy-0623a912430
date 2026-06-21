import { useState, useCallback, useRef } from 'react'
import { useStore } from '@/store'
import type { ImportedFile, Channel, FieldMapping } from '@/types'
import { CHANNEL_LABELS, TARGET_FIELDS } from '@/types'
import { Upload, FileSpreadsheet, Trash2, ChevronRight, ChevronLeft, Check, AlertCircle, X } from 'lucide-react'

const MOCK_HEADERS = ['手机号码', '微信号', '客户姓名', '意向项目', '所在城市', '备注信息', '来源页']
const MOCK_ROWS: Record<string, string>[] = Array.from({ length: 15 }, (_, i) => ({
  '手机号码': `138${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
  '微信号': `wx_${Math.random().toString(36).substring(2, 8)}`,
  '客户姓名': ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨磊', '赵敏', '黄丽', '周强', '吴秀英', '徐明', '孙涛', '马慧', '朱军', '胡雪'][i],
  '意向项目': ['双眼皮', '隆鼻', '吸脂', '玻尿酸', '热玛吉', '水光针', '祛斑', '牙齿矫正', '植发', '丰胸', '瘦脸针', '光子嫩肤', '皮秒激光', '线雕提升', '自体脂肪填充'][i],
  '所在城市': ['北京', '上海', '广州', '深圳', '成都', '杭州', '重庆', '南京', '武汉', '西安', '苏州', '长沙', '天津', '郑州', '东莞'][i],
  '备注信息': i % 3 === 0 ? '已电话沟通' : i % 3 === 1 ? '待跟进' : '',
  '来源页': `落地页_${i + 1}`,
}))

function autoMatch(header: string): string {
  const h = header.toLowerCase()
  if (/手机|phone|tel/.test(h)) return 'phone'
  if (/微信|wechat|weixin/.test(h)) return 'wechat'
  if (/姓名|name|名字/.test(h)) return 'name'
  if (/项目|project|意向/.test(h)) return 'project'
  if (/城市|city|地区/.test(h)) return 'city'
  return ''
}

function maskPhone(phone: string): string {
  if (phone.length >= 11) return phone.substring(0, 3) + '****' + phone.substring(7)
  return phone
}

const STEP_LABELS = ['文件上传', '字段映射', '导入预览']

export default function LeadImport() {
  const { addLeads, addImportedFile, updateImportedFile, addToast, importedFiles } = useStore()
  const [step, setStep] = useState(1)
  const [files, setFiles] = useState<ImportedFile[]>([])
  const [mappings, setMappings] = useState<FieldMapping[]>([])
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const parseFile = useCallback((name: string, size: number) => {
    const id = `file_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
    const file: ImportedFile = {
      id,
      name,
      channel: 'douyin',
      size,
      uploadProgress: 0,
      status: 'uploading',
      rowCount: MOCK_ROWS.length,
      headers: [...MOCK_HEADERS],
      mappings: [],
      previewData: MOCK_ROWS.map(row => ({ ...row })),
      importedAt: new Date().toISOString().split('T')[0],
    }
    setFiles(prev => [...prev, file])
    addImportedFile(file)

    setTimeout(() => {
      setFiles(prev => prev.map(f => f.id === id ? { ...f, uploadProgress: 50, status: 'parsing' as const } : f))
      updateImportedFile(id, { uploadProgress: 50, status: 'parsing' })
    }, 400)

    setTimeout(() => {
      const autoMappings = MOCK_HEADERS.map(h => ({
        sourceField: h,
        targetField: autoMatch(h),
        confidence: autoMatch(h) ? 0.9 : 0,
      }))
      setFiles(prev => prev.map(f => f.id === id ? { ...f, uploadProgress: 100, status: 'mapping' as const, mappings: autoMappings } : f))
      updateImportedFile(id, { uploadProgress: 100, status: 'mapping', mappings: autoMappings })
    }, 900)
  }, [addImportedFile, updateImportedFile])

  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.files
    if (dropped.length > 0) {
      const f = dropped[0]
      if (f.name.endsWith('.xlsx') || f.name.endsWith('.csv')) {
        parseFile(f.name, f.size)
      } else {
        addToast('error', '仅支持 .xlsx 和 .csv 格式文件')
      }
    }
  }, [parseFile, addToast])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files
    if (selected && selected.length > 0) {
      const f = selected[0]
      if (f.name.endsWith('.xlsx') || f.name.endsWith('.csv')) {
        parseFile(f.name, f.size)
      } else {
        addToast('error', '仅支持 .xlsx 和 .csv 格式文件')
      }
    }
    e.target.value = ''
  }, [parseFile, addToast])

  const removeFile = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }, [])

  const updateChannel = useCallback((id: string, channel: Channel) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, channel } : f))
  }, [])

  const goToStep2 = useCallback(() => {
    const readyFile = files.find(f => f.status === 'mapping')
    if (!readyFile) {
      addToast('warning', '请先上传文件并等待解析完成')
      return
    }
    setMappings(readyFile.mappings.length > 0 ? readyFile.mappings : MOCK_HEADERS.map(h => ({
      sourceField: h,
      targetField: autoMatch(h),
      confidence: autoMatch(h) ? 0.9 : 0,
    })))
    setStep(2)
  }, [files, addToast])

  const updateMapping = useCallback((index: number, targetField: string) => {
    setMappings(prev => prev.map((m, i) => i === index ? { ...m, targetField, confidence: targetField ? 0.9 : 0 } : m))
  }, [])

  const goToStep3 = useCallback(() => {
    const hasRequired = mappings.some(m => m.targetField === 'phone')
    if (!hasRequired) {
      addToast('warning', '请至少映射手机号字段')
      return
    }
    setStep(3)
  }, [mappings, addToast])

  const handleImport = useCallback(() => {
    const readyFile = files.find(f => f.status === 'mapping') || files[0]
    if (!readyFile) return

    const newLeads = readyFile.previewData.map((row, i) => {
      const mappedRow: Record<string, string> = {}
      mappings.forEach(m => {
        if (m.targetField && m.targetField !== '_ignore') {
          mappedRow[m.targetField] = row[m.sourceField] || ''
        }
      })
      return {
        id: `lead_imported_${Date.now()}_${i}`,
        phone: mappedRow.phone || '',
        wechat: mappedRow.wechat || '',
        name: mappedRow.name || '',
        project: mappedRow.project || '',
        city: mappedRow.city || '',
        channel: readyFile.channel,
        importDate: new Date().toISOString().split('T')[0],
        sourceFile: readyFile.name,
        duplicateScore: Math.random() * 100,
        duplicateLevel: null,
        status: 'new' as const,
        followUpPerson: '',
        notes: mappedRow.notes || '',
        isVirtualNumber: false,
      }
    })

    addLeads(newLeads)
    updateImportedFile(readyFile.id, { status: 'completed' })
    addToast('success', '导入成功')
    setStep(1)
    setFiles([])
    setMappings([])
  }, [files, mappings, addLeads, updateImportedFile, addToast])

  const readyFile = files.find(f => f.status === 'mapping') || files[0]
  const mappedCount = mappings.filter(m => m.targetField && m.targetField !== '_ignore').length
  const previewRows = readyFile?.previewData?.slice(0, 10) || []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-brand-500">线索导入</h1>
        <p className="text-sm text-gray-400 mt-1">上传线索文件，映射字段并导入系统</p>
      </div>

      <div className="flex items-center gap-2">
        {STEP_LABELS.map((label, i) => {
          const stepNum = i + 1
          const isActive = step === stepNum
          const isDone = step > stepNum
          return (
            <div key={stepNum} className="flex items-center gap-2">
              {i > 0 && <ChevronRight size={16} className={isDone ? 'text-brand-500' : 'text-gray-300'} />}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-brand-500 text-white' : isDone ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${isActive ? 'bg-white/20' : isDone ? 'bg-green-200' : 'bg-gray-200'}`}>
                  {isDone ? <Check size={12} /> : stepNum}
                </span>
                {label}
              </div>
            </div>
          )
        })}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div
            className={`card border-2 border-dashed transition-colors cursor-pointer flex flex-col items-center justify-center py-16 ${dragOver ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-brand-300 hover:bg-gray-50'}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleFileDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={40} className={dragOver ? 'text-brand-500' : 'text-gray-300'} />
            <p className="mt-4 text-base font-medium text-gray-500">拖拽文件至此或点击上传</p>
            <p className="mt-1 text-xs text-gray-400">支持 .xlsx、.csv 格式</p>
            <input ref={fileInputRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={handleFileSelect} />
          </div>

          {files.length > 0 && (
            <div className="card p-0 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-400 border-b border-gray-100 bg-gray-50/50">
                    <th className="px-4 py-3 font-medium">文件名</th>
                    <th className="px-4 py-3 font-medium">渠道</th>
                    <th className="px-4 py-3 font-medium">大小</th>
                    <th className="px-4 py-3 font-medium">状态</th>
                    <th className="px-4 py-3 font-medium w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {files.map(f => (
                    <tr key={f.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet size={16} className="text-green-500 flex-shrink-0" />
                          <span className="font-medium text-brand-500 truncate max-w-[200px]">{f.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={f.channel}
                          onChange={e => updateChannel(f.id, e.target.value as Channel)}
                          className="text-sm border border-gray-200 rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                        >
                          {(Object.entries(CHANNEL_LABELS) as [Channel, string][]).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {f.size > 1024 * 1024 ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : f.size > 1024 ? `${(f.size / 1024).toFixed(1)} KB` : `${f.size} B`}
                      </td>
                      <td className="px-4 py-3">
                        {f.status === 'uploading' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                            上传中 {f.uploadProgress}%
                          </span>
                        )}
                        {f.status === 'parsing' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            解析中
                          </span>
                        )}
                        {(f.status === 'mapping' || f.status === 'preview') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-600">
                            <Check size={12} />
                            就绪
                          </span>
                        )}
                        {f.status === 'completed' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                            已导入
                          </span>
                        )}
                        {f.status === 'error' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-600">
                            <X size={12} />
                            错误
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => removeFile(f.id)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={goToStep2}
              className="flex items-center gap-1 px-5 py-2.5 rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors"
            >
              下一步
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-3 font-medium">源字段</th>
                  <th className="px-4 py-3 font-medium"></th>
                  <th className="px-4 py-3 font-medium">目标字段</th>
                </tr>
              </thead>
              <tbody>
                {mappings.map((m, i) => {
                  const matched = m.targetField && m.targetField !== '_ignore'
                  return (
                    <tr key={i} className={`border-b border-gray-50 last:border-0 ${matched ? 'border-l-4 border-l-green-400' : 'border-l-4 border-l-amber-400'}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {matched ? <Check size={14} className="text-green-500" /> : <AlertCircle size={14} className="text-amber-500" />}
                          <span className="font-medium text-brand-500">{m.sourceField}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-300">
                        <ChevronRight size={16} />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={m.targetField}
                          onChange={e => updateMapping(i, e.target.value)}
                          className={`text-sm border rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 ${matched ? 'border-green-300' : 'border-amber-300'}`}
                        >
                          <option value="">-- 请选择 --</option>
                          {TARGET_FIELDS.map(f => (
                            <option key={f.key} value={f.key}>
                              {f.label}{f.required ? ' (必填)' : ''}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1 px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <ChevronLeft size={16} />
              上一步
            </button>
            <button
              onClick={goToStep3}
              className="flex items-center gap-1 px-5 py-2.5 rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors"
            >
              下一步
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && readyFile && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-brand-500">{readyFile.rowCount}</p>
              <p className="text-xs text-gray-400 mt-1">总行数</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{mappedCount}</p>
              <p className="text-xs text-gray-400 mt-1">已映射字段</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-orange-500">{CHANNEL_LABELS[readyFile.channel]}</p>
              <p className="text-xs text-gray-400 mt-1">导入渠道</p>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-3 font-medium w-10">#</th>
                  {mappings.filter(m => m.targetField && m.targetField !== '_ignore').map(m => (
                    <th key={m.targetField} className="px-4 py-3 font-medium">
                      {TARGET_FIELDS.find(f => f.key === m.targetField)?.label || m.targetField}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, ri) => (
                  <tr key={ri} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                    <td className="px-4 py-2.5 text-gray-400">{ri + 1}</td>
                    {mappings.filter(m => m.targetField && m.targetField !== '_ignore').map(m => (
                      <td key={m.targetField} className="px-4 py-2.5 text-brand-500">
                        {m.targetField === 'phone' ? maskPhone(row[m.sourceField] || '') : row[m.sourceField] || '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-1 px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <ChevronLeft size={16} />
              上一步
            </button>
            <button
              onClick={handleImport}
              className="flex items-center gap-1 px-5 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
            >
              <Check size={16} />
              确认导入
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
