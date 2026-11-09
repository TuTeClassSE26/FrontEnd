import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentLearningPathMapFilter } from '../../hooks/useStudentLearningPath'
import type { StudentLearningStage } from '../../types/studentLearningPath.types'

interface StudentLearningPathMapProps {
  stages: StudentLearningStage[]
  selectedStageId: number
  mapFilter: StudentLearningPathMapFilter
  onFilterChange: (filter: StudentLearningPathMapFilter) => void
  onSelectStage: (stage: StudentLearningStage) => void
}

export function StudentLearningPathMap({
  stages,
  selectedStageId,
  mapFilter,
  onFilterChange,
  onSelectStage,
}: StudentLearningPathMapProps) {
  return (
    <section className="slp-map-wrapper" aria-label="Bản đồ lộ trình học tập 8 chặng">
      <div className="slp-map-filter">
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#16a34a"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
        <select
          aria-label="Lọc hiển thị lộ trình"
          value={mapFilter}
          onChange={(e) => onFilterChange(e.target.value as StudentLearningPathMapFilter)}
        >
          <option value="all">Toàn bộ lộ trình</option>
          <option value="completed">Chặng đã mở / hoàn thành</option>
          <option value="locked">Chặng chưa mở</option>
        </select>
      </div>

      <img
        src={GAMIFICATION_ASSETS.islandMap}
        alt="Bản đồ hành trình học tập"
        className="slp-map-image"
      />

      <svg className="slp-map-paths" viewBox="0 0 1000 660" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M 150 475 Q 210 420 275 390 T 465 490 Q 515 440 520 385 Q 400 325 270 260 Q 340 220 425 230 Q 515 245 585 265 Q 595 200 560 155"
          fill="none"
          stroke="rgba(255, 255, 255, 0.88)"
          strokeWidth="4"
          strokeDasharray="10 10"
          strokeLinecap="round"
        />
      </svg>

      {stages.map((stage) => {
        const isSelected = stage.id === selectedStageId
        const isCompleted = stage.variant === 'completed'
        const isActive = stage.variant === 'active'
        const barPercent =
          stage.overviewBarPercent ??
          (stage.totalCount > 0 ? Math.round((stage.completedCount / stage.totalCount) * 100) : 0)

        const dimmed =
          (mapFilter === 'completed' && !isCompleted) ||
          (mapFilter === 'locked' && isCompleted)

        return (
          <button
            key={stage.id}
            type="button"
            className={[
              'slp-stage-node',
              `slp-stage-node--${stage.variant}`,
              isSelected ? 'slp-stage-node--selected' : '',
              dimmed ? 'slp-stage-node--dimmed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{
              left: stage.mapPosition.left,
              top: stage.mapPosition.top,
            }}
            onClick={() => onSelectStage(stage)}
            aria-label={`Chặng ${stage.id}: ${stage.weekLabel} - ${stage.title}`}
          >
            <span className="slp-stage-node__badges">
              <span className="slp-stage-node__num">{stage.id}</span>
              <span className="slp-stage-node__status" aria-hidden="true">
                {isCompleted ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : isActive ? (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="7 4 20 12 7 20 7 4" />
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
                  </svg>
                )}
              </span>
            </span>

            <span className="slp-stage-node__card">
              <span className="slp-stage-node__week">{stage.weekLabel}</span>
              <span className="slp-stage-node__title">{stage.title}</span>
              {stage.showProgressBar ? (
                <>
                  <span className="slp-stage-node__meta">
                    {stage.overviewMetaText ?? `${stage.completedCount}/${stage.totalCount} nhiệm vụ`}
                  </span>
                  <span className="slp-stage-node__bar" aria-hidden="true">
                    <span
                      className="slp-stage-node__bar-fill"
                      style={{ width: `${barPercent}%` }}
                    />
                  </span>
                </>
              ) : (
                <span className="slp-stage-node__meta">
                  {stage.statusFooterText ?? 'Chưa mở'}
                </span>
              )}
            </span>
          </button>
        )
      })}

      <div className="slp-map-legend-overlay" aria-label="Chú thích bản đồ">
        <span className="slp-map-legend-item">
          <span className="slp-map-legend-dot slp-map-legend-dot--green" aria-hidden="true">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
          Đã hoàn thành
        </span>
        <span />
        <span />

        <span className="slp-map-legend-item">
          <span className="slp-map-legend-dot slp-map-legend-dot--green" aria-hidden="true">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
          Đang mở
        </span>

        <span className="slp-map-legend-item">
          <span className="slp-map-legend-dot slp-map-legend-dot--blue" aria-hidden="true">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
            </svg>
          </span>
          Chưa mở
        </span>

        <span className="slp-map-legend-item">
          <span className="slp-map-legend-dot slp-map-legend-dot--dashed" aria-hidden="true" />
          Sắp mở
        </span>
      </div>
    </section>
  )
}

