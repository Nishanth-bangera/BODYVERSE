import { useMemo } from 'react'
import { Activity, AlertTriangle } from 'lucide-react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { projectDays } from '../../engine/project.ts'
import { SYSTEMS } from '../../engine/simulate.ts'
import type { SystemId } from '../../engine/types.ts'
import { useBodyStore } from '../../store/useBodyStore.ts'

const lineColors: Record<SystemId, string> = {
  neural: '#b09cff',
  cardio: '#ff8ea8',
  resp: '#6edbea',
  muscular: '#69dfb6',
  skeletal: '#f0c66f',
  digestive: '#86a9ff',
}

export function TimelineChart() {
  const result = useBodyStore((store) => store.result)
  const input = result.input

  const { chartData, failed } = useMemo(() => {
    try {
      if (!result.scores || result.scores.length === 0) {
        return { chartData: [], failed: false }
      }
      const projected = projectDays(input, 90, result.state)
      if (projected.length < 90) {
        return { chartData: [], failed: true }
      }
      const points = [
        { label: 'Today', scores: result.scores },
        { label: 'Day 7', scores: projected[6]?.scores ?? result.scores },
        { label: 'Day 30', scores: projected[29]?.scores ?? result.scores },
        { label: 'Day 90', scores: projected[89]?.scores ?? result.scores },
      ]
      const rows = points.map(({ label, scores }) => ({
        day: label,
        ...Object.fromEntries(scores.map(({ id, score }) => [id, score])),
      }))
      return { chartData: rows, failed: false }
    } catch {
      return { chartData: [], failed: true }
    }
  }, [input, result.state, result.scores])

  return (
    <section className="timeline-section panel-card" aria-labelledby="timeline-heading">
      <div className="time-panel-header timeline-header">
        <div className="panel-title">
          <span className="panel-icon timeline-icon"><Activity size={16} /></span>
          <div>
            <span className="dashboard-kicker">MODEL SCORE TRAJECTORY</span>
            <h3 id="timeline-heading">System timeline</h3>
          </div>
        </div>
        <span className="timeline-range-label">TODAY → DAY 90</span>
      </div>
      <p className="timeline-description">
        Projected scores if these same lifestyle inputs continue. Hover or tap a point to inspect its simulated values.
      </p>
      {failed || chartData.length === 0 ? (
        <div className="panel-empty-state" role="status">
          <AlertTriangle size={18} />
          <strong>Timeline chart unavailable</strong>
          <p>Projection points could not be generated from the current inputs. Reset inputs to restore the 90-day trajectory.</p>
        </div>
      ) : (
        <div
          className="chart-wrap"
          role="img"
          aria-label="Line chart of all six simulated body system scores today and on days 7, 30, and 90"
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={200}>
            <LineChart data={chartData} margin={{ top: 14, right: 14, bottom: 4, left: -12 }}>
              <CartesianGrid stroke="rgba(176,181,224,.10)" strokeDasharray="3 5" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: '#9ca0b5', fontSize: 11 }}
                axisLine={{ stroke: 'rgba(176,181,224,.16)' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 20, 40, 60, 80, 100]}
                tick={{ fill: '#898da3', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: '#111421',
                  border: '1px solid rgba(174,165,255,.24)',
                  borderRadius: 8,
                  color: '#e8e8f0',
                  fontSize: 12,
                }}
                itemStyle={{ padding: '2px 0' }}
                formatter={(value, name) => [
                  Number(value).toFixed(0),
                  SYSTEMS.find((system) => system.id === name)?.name ?? name,
                ]}
                labelStyle={{ color: '#a8a2df', paddingBottom: 5 }}
              />
              <Legend
                verticalAlign="bottom"
                wrapperStyle={{ paddingTop: 10 }}
                iconType="circle"
                iconSize={8}
                formatter={(value) => (
                  <span style={{ color: '#b4b8ca', fontSize: 11 }}>
                    {SYSTEMS.find((system) => system.id === value)?.name ?? value}
                  </span>
                )}
              />
              {SYSTEMS.map(({ id }) => (
                <Line
                  key={id}
                  type="monotone"
                  dataKey={id}
                  name={id}
                  stroke={lineColors[id]}
                  strokeWidth={2.2}
                  dot={{ r: 3.5, fill: lineColors[id], stroke: '#0d101a', strokeWidth: 1.5 }}
                  activeDot={{ r: 5.5, stroke: '#f1efff', strokeWidth: 1.5 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="timeline-disclaimer">
        Rule-based educational simulation only. Future results are illustrative, not medical predictions.
      </p>
    </section>
  )
}
