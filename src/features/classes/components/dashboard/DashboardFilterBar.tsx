import { DatePicker, Segmented, Select } from 'antd'
import type { Dayjs } from 'dayjs'
import { weekLabel, type SessionStatsMode } from '../../utils/sessionStatsRange'

const modes: { value: SessionStatsMode; label: string }[] = [
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
  { value: 'year', label: 'Năm' },
  { value: 'custom', label: 'Tùy chọn' },
]

const ALL = '__all__'

interface DashboardFilterBarProps {
  mode: SessionStatsMode
  anchor: Dayjs
  custom: [Dayjs, Dayjs]
  classId: string | null
  classOptions: { value: string; label: string }[]
  onMode: (mode: SessionStatsMode) => void
  onAnchor: (anchor: Dayjs) => void
  onCustom: (range: [Dayjs, Dayjs]) => void
  onClass: (classId: string | null) => void
}

/** Một bộ lọc chung cho cả trang: đổi kỳ hoặc lớp thì mọi khối cùng đổi. */
export function DashboardFilterBar(props: DashboardFilterBarProps) {
  const { mode, anchor, custom, classId, classOptions } = props
  return (
    <div className="tdash-filter" role="group" aria-label="Bộ lọc dashboard">
      <Segmented<SessionStatsMode>
        aria-label="Kỳ thống kê"
        value={mode}
        options={modes}
        onChange={props.onMode}
      />
      {mode === 'custom' ? (
        <DatePicker.RangePicker
          aria-label="Khoảng thời gian"
          format="DD/MM/YYYY"
          allowClear={false}
          value={custom}
          onChange={value => {
            if (value?.[0] && value[1]) props.onCustom([value[0], value[1]])
          }}
        />
      ) : (
        <DatePicker
          aria-label="Chọn thời gian"
          allowClear={false}
          picker={mode === 'week' ? 'date' : mode}
          format={mode === 'week' ? value => weekLabel(value) : mode === 'month' ? '[Tháng] MM/YYYY' : '[Năm] YYYY'}
          value={anchor}
          onChange={value => value && props.onAnchor(value)}
        />
      )}
      <Select
        aria-label="Chọn lớp"
        className="tdash-filter__class"
        value={classId ?? ALL}
        showSearch={{ optionFilterProp: 'label' }}
        popupMatchSelectWidth={false}
        options={[{ value: ALL, label: `Tất cả lớp (${classOptions.length})` }, ...classOptions]}
        onChange={value => props.onClass(value === ALL ? null : value)}
      />
    </div>
  )
}
