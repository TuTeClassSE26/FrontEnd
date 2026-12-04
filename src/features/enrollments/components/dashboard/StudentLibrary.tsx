import { useQuery } from '@tanstack/react-query'
import { Alert, Input, Select, Table, message } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getStudentExams } from '@/features/assignments/api/studentAssignments.api'
import { materialsApi } from '@/features/materials/materials.api'
import { MaterialViewer, previewKind, type PreviewableMaterial } from '@/features/materials'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { getStudentMaterials, type StudentSharedMaterial } from '../../api/studentMaterials.api'
import type { StudentDashboardClassOption } from '../../types/studentDashboard.types'

type LibraryRange = 'all' | '30d' | '90d'
type LibraryFormat = 'all' | 'pdf' | 'word' | 'excel' | 'ppt' | 'media' | 'link'
type LibraryKind = 'all' | 'material' | 'assignment'
type FileFormat = Exclude<LibraryFormat, 'all'> | 'other'

interface LibraryRow {
  key: string
  name: string
  classId: string
  className: string
  kind: 'material' | 'assignment'
  format: FileFormat
  at: string
  material?: StudentSharedMaterial
}

const formatLabels: Record<FileFormat, string> = {
  pdf: 'PDF',
  word: 'Word',
  excel: 'Excel',
  ppt: 'PowerPoint',
  media: 'Ảnh/video',
  link: 'Link',
  other: 'Tài liệu',
}

function fileFormat(material: StudentSharedMaterial): FileFormat {
  if (material.kind === 'links') return 'link'
  if (material.kind === 'media') return 'media'
  const ext = material.fileName?.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (ext === 'doc' || ext === 'docx') return 'word'
  if (ext === 'xls' || ext === 'xlsx') return 'excel'
  if (ext === 'ppt' || ext === 'pptx') return 'ppt'
  return 'other'
}

function inRange(value: string, range: LibraryRange) {
  if (range === 'all') return true
  return dayjs(value).isAfter(dayjs().subtract(range === '30d' ? 30 : 90, 'day'))
}

export function StudentLibrary({ classes }: { classes: StudentDashboardClassOption[] }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [classId, setClassId] = useState('')
  const [range, setRange] = useState<LibraryRange>('all')
  const [format, setFormat] = useState<LibraryFormat>('all')
  const [kind, setKind] = useState<LibraryKind>('all')
  const exams = useQuery({ queryKey: ['student', 'exams', 'library'], queryFn: () => getStudentExams() })
  const materials = useQuery({ queryKey: ['student', 'materials', 'library'], queryFn: () => getStudentMaterials() })

  const rows = useMemo(() => {
    const assignments: LibraryRow[] = (exams.data ?? []).map(exam => ({
      key: `exam-${exam.examId}`,
      name: exam.name,
      classId: exam.classId,
      className: exam.className,
      kind: 'assignment',
      format: 'other',
      at: exam.availableFrom,
    }))
    const shared: LibraryRow[] = (materials.data ?? []).map(item => ({
      key: `material-${item.classId}-${item.materialId}`,
      name: item.title,
      classId: item.classId,
      className: item.className,
      kind: 'material',
      format: fileFormat(item),
      at: item.createdAt,
      material: item,
    }))
    const query = search.trim().toLocaleLowerCase('vi')
    return [...assignments, ...shared]
      .filter(row => !classId || row.classId === classId)
      .filter(row => !query || row.name.toLocaleLowerCase('vi').includes(query))
      .filter(row => inRange(row.at, range))
      .filter(row => kind === 'all' || row.kind === kind)
      .filter(row => kind === 'assignment' || format === 'all' || (row.kind === 'material' && row.format === format))
      .sort((a, b) => dayjs(b.at).valueOf() - dayjs(a.at).valueOf())
  }, [classId, exams.data, format, kind, materials.data, range, search])

  const classOptions = useMemo(() => {
    const names = new Map(classes.map(item => [item.classId, item.className]))
    for (const row of [...(exams.data ?? []), ...(materials.data ?? [])]) names.set(row.classId, row.className)
    return [...names].map(([value, label]) => ({ value, label }))
  }, [classes, exams.data, materials.data])

  const [previewing, setPreviewing] = useState<PreviewableMaterial | null>(null)

  async function openRow(row: LibraryRow) {
    if (row.kind === 'assignment') {
      const examId = row.key.slice('exam-'.length)
      navigate(`/student/assignments?classId=${encodeURIComponent(row.classId)}&assignmentId=${encodeURIComponent(examId)}`)
      return
    }
    const material = row.material
    if (!material) return
    if (material.kind === 'links' && material.link) {
      window.open(material.link, '_blank', 'noopener,noreferrer')
      return
    }
    const file: PreviewableMaterial = { materialId: material.materialId, title: material.title, fileName: material.fileName, kind: material.kind }
    if (previewKind(file)) {
      setPreviewing(file)
      return
    }
    try {
      await materialsApi.download(file)
    } catch (error) {
      message.error(getApiErrorMessage(error))
    }
  }

  const failed = exams.isError && materials.isError
  return (
    <section className="student-dashboard-panel student-library">
      <div className="student-library-filters">
        <Input allowClear placeholder="Tìm theo tên" value={search} onChange={event => setSearch(event.target.value)} />
        <Select value={classId} onChange={setClassId} options={[{ value: '', label: 'Tất cả lớp' }, ...classOptions]} />
        <Select
          value={range}
          onChange={setRange}
          options={[
            { value: 'all', label: 'Tất cả thời gian' },
            { value: '30d', label: '30 ngày' },
            { value: '90d', label: '3 tháng' },
          ]}
        />
        {kind !== 'assignment' && (
          <Select
            value={format}
            onChange={setFormat}
            options={[
              { value: 'all', label: 'Tất cả định dạng' },
              { value: 'pdf', label: 'PDF' },
              { value: 'word', label: 'Word' },
              { value: 'excel', label: 'Excel' },
              { value: 'ppt', label: 'PowerPoint' },
              { value: 'media', label: 'Ảnh/video' },
              { value: 'link', label: 'Link' },
            ]}
          />
        )}
        <Select
          value={kind}
          onChange={setKind}
          options={[
            { value: 'all', label: 'Tất cả loại' },
            { value: 'material', label: 'Tài liệu' },
            { value: 'assignment', label: 'Bài tập' },
          ]}
        />
      </div>
      {failed && (
        <Alert type="error" showIcon message="Không tải được danh sách" action={<button type="button" onClick={() => { void exams.refetch(); void materials.refetch() }}>Thử lại</button>} />
      )}
      {!failed && materials.isError && <Alert type="warning" showIcon message="Chưa tải được tài liệu giáo viên đã chia sẻ" />}
      {!failed && exams.isError && <Alert type="warning" showIcon message="Chưa tải được danh sách bài tập" />}
      <Table
        rowKey="key"
        loading={exams.isLoading || materials.isLoading}
        pagination={{ defaultPageSize: 10, showSizeChanger: true, pageSizeOptions: [5, 10, 15, 20] }}
        dataSource={failed ? [] : rows}
        locale={{ emptyText: 'Chưa có tài liệu hoặc bài tập' }}
        onRow={row => ({ onClick: () => void openRow(row) })}
        columns={[
          { title: 'Tên', dataIndex: 'name', align: 'center' },
          { title: 'Lớp', dataIndex: 'className', align: 'center' },
          { title: 'Loại', dataIndex: 'kind', align: 'center', render: (value: LibraryRow['kind']) => (value === 'assignment' ? 'Bài tập' : 'Tài liệu') },
          { title: 'Định dạng', dataIndex: 'format', align: 'center', render: (value: FileFormat, row: LibraryRow) => (row.kind === 'assignment' ? '—' : formatLabels[value]) },
          { title: 'Ngày', dataIndex: 'at', align: 'center', render: (value: string) => (value ? dayjs(value).format('DD/MM/YYYY') : '—') },
        ]}
      />
      <MaterialViewer material={previewing} onClose={() => setPreviewing(null)} />
    </section>
  )
}
