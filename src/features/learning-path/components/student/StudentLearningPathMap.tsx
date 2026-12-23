import { useEffect, useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentLearningStage } from '../../types/studentLearningPath.types'
import { clampPage, pageCount, pageOfIndex, pageSlice } from '../../utils/pagination'
import { IslandRoute, nodesFor, STOPS } from '../LearningPathMapRoute'
import { MapStage } from '../LearningPathMapStage'
import { StudentPager } from './StudentPager'

interface StudentLearningPathMapProps {
  stages: StudentLearningStage[]
  selectedStageId: number
  chestUnlocked: boolean
  onSelectStage: (stage: StudentLearningStage) => void
  onOpenChest: () => void
}

/**
 * The student's overview map. It is the island, road, route, chest and pin layout of the teacher's plan map
 * (`LearningPathMapView`): up to four pins along the road per page. A path with more stages is split into
 * pages of four ("islands"); the treasure chest sits on the last page.
 * The stops are the same `MapStage` as the weeks of the plan map.
 */
export function StudentLearningPathMap({
  stages,
  selectedStageId,
  chestUnlocked,
  onSelectStage,
  onOpenChest,
}: StudentLearningPathMapProps) {
  const pages = pageCount(stages.length)
  const selectedIndex = stages.findIndex((stage) => stage.id === selectedStageId)
  const [pickedPage, setPickedPage] = useState(() => pageOfIndex(selectedIndex, stages.length))

  // Follow the selected stage (picked in the detail view or the carousel) to its page.
  useEffect(() => {
    setPickedPage(pageOfIndex(selectedIndex, stages.length))
  }, [selectedIndex, stages.length])

  const page = clampPage(pickedPage, stages.length)
  const isLastPage = page === pages - 1
  const onMap = pageSlice(stages, page)
  const shown = Math.max(1, onMap.length)
  const nodes = nodesFor(shown).slice(0, onMap.length)
  const allDone = stages.every((stage) => stage.variant === 'completed')
  const done = onMap.map((stage, index) =>
    index < onMap.length - 1 || !isLastPage ? stage.variant === 'completed' : allDone,
  )

  return (
    <div className="lpm lpm--solo slp-lpm">
      <section className="lpm-map" aria-label="Bản đồ lộ trình học tập">
        <img src={GAMIFICATION_ASSETS.islandMap} alt="" className="lpm-map-img" draggable={false} />
        <IslandRoute nodes={nodes} stops={STOPS[shown]} done={done} />

        {onMap.map((stage, index) => {
          const completed = stage.variant === 'completed'
          const active = stage.variant === 'active'
          const barPercent =
            stage.overviewBarPercent ??
            (stage.totalCount > 0 ? Math.round((stage.completedCount / stage.totalCount) * 100) : 0)
          return (
            <MapStage
              key={stage.id}
              pos={nodes[index]}
              tone={completed ? 'ok' : active ? 'active' : 'idle'}
              icon={completed ? 'check' : active ? 'play' : 'lock'}
              number={stage.id}
              label={stage.weekLabel}
              title={stage.title}
              meta={
                stage.showProgressBar
                  ? (stage.overviewMetaText ?? `${stage.completedCount}/${stage.totalCount} nhiệm vụ`)
                  : (stage.statusFooterText ?? 'Chưa mở')
              }
              bar={stage.showProgressBar ? { kind: 'percent', value: barPercent } : undefined}
              selected={stage.id === selectedStageId}
              ariaLabel={`${stage.weekLabel}: ${stage.title}`}
              onClick={() => onSelectStage(stage)}
            />
          )
        })}

        {isLastPage && (
          <button
            type="button"
            className={`lpm-chest ${chestUnlocked ? 'is-set' : 'is-empty'}`}
            aria-label={chestUnlocked ? 'Rương báu đã mở khóa' : 'Rương báu chưa mở khóa'}
            onClick={onOpenChest}
          >
            <img src={GAMIFICATION_ASSETS.rewardChestGlow} alt="" draggable={false} />
            {!chestUnlocked && <img className="lpm-chest-gray" src={GAMIFICATION_ASSETS.rewardChestGray} alt="" draggable={false} />}
          </button>
        )}

        {!isLastPage && (
          <button
            type="button"
            className="slp-next-island"
            onClick={() => setPickedPage(page + 1)}
            aria-label="Sang đảo tiếp theo"
          >
            Đảo tiếp theo ›
          </button>
        )}
      </section>

      <StudentPager
        className="slp-pager--map"
        total={stages.length}
        page={page}
        pages={pages}
        noun="Chặng"
        onChange={(next) => setPickedPage(clampPage(next, stages.length))}
      />
    </div>
  )
}
