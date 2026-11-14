import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentLearningStage } from '../../types/studentLearningPath.types'
import { IslandRoute, MAX_NODES, nodesFor, STOPS } from '../LearningPathMapRoute'
import { MapStage } from '../LearningPathMapStage'

interface StudentLearningPathMapProps {
  stages: StudentLearningStage[]
  selectedStageId: number
  chestUnlocked: boolean
  onSelectStage: (stage: StudentLearningStage) => void
  onOpenChest: () => void
}

/**
 * The student's overview map. It is the island, road, route, chest and pin layout of the teacher's plan map
 * (`LearningPathMapView`): up to four pins along the road.
 * The stops are the same `MapStage` as the weeks of the plan map.
 */
export function StudentLearningPathMap({
  stages,
  selectedStageId,
  chestUnlocked,
  onSelectStage,
  onOpenChest,
}: StudentLearningPathMapProps) {
  const onMap = stages.slice(0, MAX_NODES)
  const shown = Math.max(1, onMap.length)
  const nodes = nodesFor(shown).slice(0, onMap.length)
  const allDone = stages.every((stage) => stage.variant === 'completed')
  const done = onMap.map((stage, index) => (index < onMap.length - 1 ? stage.variant === 'completed' : allDone))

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

        <button
          type="button"
          className={`lpm-chest ${chestUnlocked ? 'is-set' : 'is-empty'}`}
          aria-label={chestUnlocked ? 'Rương báu đã mở khóa' : 'Rương báu chưa mở khóa'}
          onClick={onOpenChest}
        >
          <img src={GAMIFICATION_ASSETS.rewardChestGlow} alt="" draggable={false} />
          {!chestUnlocked && <img className="lpm-chest-gray" src={GAMIFICATION_ASSETS.rewardChestGray} alt="" draggable={false} />}
        </button>
      </section>
    </div>
  )
}
