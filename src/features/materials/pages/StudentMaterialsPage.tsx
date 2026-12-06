import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, DatePicker, Empty, Input, Pagination, Select, Spin, message } from 'antd'
import { FileTextFilled, LinkOutlined, PictureOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { MaterialRepositoryHeader } from '@/features/assignments/components/teacher/bank/MaterialRepositoryHeader'
import { tuitionRange, weekLabel, type TuitionRangeMode } from '@/features/tuition'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { getStudentMaterials, type StudentSharedMaterial } from '../api/studentMaterials.api'
import { MaterialThumbnail } from '../components/MaterialThumbnail'
import { MaterialViewer, type PreviewableMaterial } from '../components/viewer/MaterialViewer'
import { materialsApi, previewKind } from '../materials.api'
import {
  filterStudentMaterials,
  materialSizeLabel,
  studentMaterialClasses,
  studentMaterialFormatLabels,
  type StudentMaterialFormat,
  type StudentMaterialKind,
} from '../utils/studentMaterialFilter'
import '@/features/assignments/assignment-bank.css'
import '../materials.css'

const PAGE_SIZE = 20

const rangeModes: { value: TuitionRangeMode; label: string }[] = [
  { value: 'all', label: 'Tất cả thời gian' },
  { value: 'week', label: 'Theo tuần' },
  { value: 'month', label: 'Theo tháng' },
  { value: 'custom', label: 'Khoảng thời gian' },
]

const kindOptions: { value: StudentMaterialKind; label: string }[] = [
  { value: '', label: 'Tất cả loại' },
  { value: 'media', label: 'Ảnh & video' },
  { value: 'docs', label: 'Tài liệu' },
  { value: 'links', label: 'Link' },
]

const formatOptions: { value: '' | StudentMaterialFormat; label: string }[] = [
  { value: '', label: 'Tất cả định dạng' },
  ...(['pdf', 'word', 'excel', 'ppt', 'media', 'link', 'other'] as const).map(value => ({ value, label: studentMaterialFormatLabels[value] })),
]

export default function StudentMaterialsPage() {
  const [params, setParams] = useSearchParams()
  const classId = params.get('classId') ?? ''
  const [mode, setMode] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<StudentMaterialKind>('')
  const [format, setFormat] = useState<'' | StudentMaterialFormat>('')
  const [rangeMode, setRangeMode] = useState<TuitionRangeMode>('all')
  const [anchor, setAnchor] = useState<Dayjs>(() => dayjs())
  const [custom, setCustom] = useState<[Dayjs, Dayjs]>(() => [dayjs().subtract(1, 'month'), dayjs()])
  const [page, setPage] = useState(1)
  const [previewing, setPreviewing] = useState<PreviewableMaterial | null>(null)

  const query = useQuery({ queryKey: ['student', 'materials', 'library'], queryFn: () => getStudentMaterials() })
  const range = tuitionRange(rangeMode, anchor, custom)
  const items = query.data ?? []
  const classOptions = useMemo(() => studentMaterialClasses(query.data ?? []), [query.data])
  const files = filterStudentMaterials(items, { search, classId, kind, format, start: range.start, end: range.end })
  const pageFiles = files.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const filtered = Boolean(search || classId || kind || format || rangeMode !== 'all')

  function reset<T>(setter: (value: T) => void) {
    return (value: T) => { setter(value); setPage(1) }
  }

  function changeClass(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('classId', value)
    else next.delete('classId')
    setParams(next, { replace: true })
    setPage(1)
  }

  async function open(material: StudentSharedMaterial) {
    if (material.kind === 'links') {
      if (material.link) window.open(material.link, '_blank', 'noopener,noreferrer')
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

  return (
    <div className="materials-repository-page material-library student-material-library">
      <MaterialRepositoryHeader
        currentFolder={null}
        title="Tài liệu"
        subtitle="Tài liệu giáo viên đã chia sẻ trong các lớp bạn đang học."
        viewMode={mode}
        onViewModeChange={setMode}
      />
      <div className="material-library-toolbar student-material-toolbar">
        <Input.Search aria-label="Tìm tài liệu" placeholder="Tìm theo tên…" allowClear value={search} onChange={event => reset(setSearch)(event.target.value)} />
        <Select aria-label="Lọc lớp" value={classId} onChange={changeClass} options={[{ value: '', label: 'Tất cả lớp' }, ...classOptions]} />
        <Select aria-label="Lọc thời gian" value={rangeMode} onChange={reset(setRangeMode)} options={rangeModes} />
        {(rangeMode === 'week' || rangeMode === 'month') && (
          <DatePicker
            aria-label={rangeMode === 'week' ? 'Chọn tuần' : 'Chọn tháng'}
            allowClear={false}
            picker={rangeMode === 'week' ? 'date' : 'month'}
            format={rangeMode === 'week' ? value => weekLabel(value) : 'MM/YYYY'}
            value={anchor}
            onChange={value => value && reset(setAnchor)(value)}
          />
        )}
        {rangeMode === 'custom' && (
          <>
            <DatePicker
              aria-label="Từ ngày"
              placeholder="Từ ngày"
              format="DD/MM/YYYY"
              allowClear={false}
              value={custom[0]}
              disabledDate={day => day.isAfter(custom[1], 'day')}
              onChange={value => value && reset(setCustom)([value, custom[1]])}
            />
            <DatePicker
              aria-label="Đến ngày"
              placeholder="Đến ngày"
              format="DD/MM/YYYY"
              allowClear={false}
              value={custom[1]}
              disabledDate={day => day.isBefore(custom[0], 'day')}
              onChange={value => value && reset(setCustom)([custom[0], value])}
            />
          </>
        )}
        <Select aria-label="Lọc loại tài liệu" value={kind} onChange={reset(setKind)} options={kindOptions} />
        <Select aria-label="Lọc định dạng" value={format} onChange={reset(setFormat)} options={formatOptions} />
      </div>
      {query.isError && (
        <Alert type="error" showIcon title={getApiErrorMessage(query.error, 'Không tải được tài liệu.')} action={<Button onClick={() => void query.refetch()}>Tải lại</Button>} />
      )}
      {query.isPending ? <Spin /> : !query.isError && (
        <section className="material-files-section">
          <h2 className="material-repo-section-title">
            {rangeMode === 'all' ? 'Tất cả tài liệu' : range.label} · {files.length} tài liệu
          </h2>
          <div className={mode === 'grid' ? 'material-files-grid' : 'material-files-list'}>
            {pageFiles.map(file => (
              <article
                key={`${file.classId}-${file.materialId}`}
                className={mode === 'grid' ? 'material-file-card' : 'material-file-row'}
                tabIndex={0}
                role="button"
                aria-label={(file.kind === 'links' ? 'Mở link ' : previewKind(file) ? 'Xem ' : 'Tải ') + file.title}
                onClick={() => void open(file)}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); void open(file) } }}
              >
                {mode === 'grid' && (
                  <div className="material-file-card__preview-frame">
                    <MaterialThumbnail material={file} fallback={<>
                      {file.kind === 'media' ? <PictureOutlined /> : file.kind === 'links' ? <LinkOutlined /> : <FileTextFilled />}
                      <span>{file.kind === 'links' ? 'LINK' : file.fileName?.split('.').pop()?.toUpperCase()}</span>
                    </>} />
                  </div>
                )}
                <div className={mode === 'grid' ? 'material-file-card__footer' : 'material-library-row-content'}>
                  <div className="material-file-card__badge"><FileTextFilled /></div>
                  <div className="material-file-card__meta">
                    <h5 className="material-file-card__title" title={file.title}>{file.title}</h5>
                    <div className="material-file-card__subinfo">
                      {file.className} · {dayjs(file.createdAt).format('DD/MM/YYYY')}
                      {file.kind !== 'links' && file.fileSize > 0 && ` · ${materialSizeLabel(file.fileSize)}`}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!files.length && (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={items.length && filtered ? 'Không có tài liệu phù hợp với bộ lọc.' : 'Giáo viên chưa chia sẻ tài liệu nào.'}
            />
          )}
          <Pagination current={page} total={files.length} pageSize={PAGE_SIZE} showSizeChanger={false} hideOnSinglePage onChange={setPage} />
        </section>
      )}
      <MaterialViewer material={previewing} onClose={() => setPreviewing(null)} />
    </div>
  )
}
