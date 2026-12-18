import { useEffect, useRef, useState } from 'react';
import ApexCharts from 'apexcharts';

const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'short' });
const percent = (part, total) => total ? Math.round(part / total * 100) : 0;

const chartBase = {
  background: 'transparent',
  foreColor: '#b3c2d7',
  fontFamily: '"JetBrains Mono Variable", monospace',
  toolbar: { show: false },
  zoom: { enabled: false },
};

function Chart({ options }) {
  const target = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const chart = new ApexCharts(target.current, {
      ...options,
      theme: { mode: 'dark' },
      chart: {
        ...chartBase,
        ...options.chart,
        animations: { enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches },
      },
    });
    let mounted = true;
    chart.render().catch(() => {
      if (mounted) setFailed(true);
    });
    return () => {
      mounted = false;
      chart.destroy();
    };
  }, [options]);

  return (
    <>
      <div ref={target} className="personal-chart" aria-hidden="true" />
      {failed && <p className="hint" role="status">Не удалось отобразить график. Числа приведены ниже.</p>}
    </>
  );
}

export default function PersonalStats({ progress }) {
  const { training, totals, exams } = progress;
  const answered = training.index + Number(training.selected !== null);
  const trainingTotal = totals.correct + totals.incorrect;
  const recentExams = exams.slice(-8);
  const firstExamNumber = exams.length - recentExams.length + 1;
  const examNumber = index => `№ ${firstExamNumber + index}`;

  return (
    <div className="personal-stats">
      <dl className="stats-metrics">
        <div><dt>В текущем проходе</dt><dd>{answered} / {training.questions.length}</dd></div>
        <div><dt>Точность в тренировке</dt><dd>{trainingTotal ? `${percent(totals.correct, trainingTotal)}%` : '—'}</dd></div>
        <div><dt>Проходов завершено</dt><dd>{totals.completed}</dd></div>
        <div><dt>Зачётов завершено</dt><dd>{exams.length}</dd></div>
      </dl>
      <div className="stats-charts">
        <section className="chart-card" aria-labelledby="training-chart-title">
          <h2 id="training-chart-title">Ответы в тренировке</h2>
          {trainingTotal > 0 ? (
            <Chart options={{
              chart: { type: 'donut', height: 224 },
              labels: ['Верно', 'Ошибки'],
              series: [totals.correct, totals.incorrect],
              colors: ['#e5bb83', '#5d93db'],
              legend: { show: false },
              dataLabels: { enabled: false },
              stroke: { width: 0 },
              plotOptions: { pie: { donut: { size: '74%' } } },
              tooltip: { theme: 'dark' },
            }} />
          ) : <p className="hint chart-empty">График появится после первого ответа.</p>}
          <dl className="chart-legend">
            <div className="legend-correct"><dt>Верно</dt><dd>{totals.correct}</dd></div>
            <div className="legend-incorrect"><dt>Ошибки</dt><dd>{totals.incorrect}</dd></div>
          </dl>
        </section>
        <section className="chart-card" aria-labelledby="exam-chart-title">
          <h2 id="exam-chart-title">Результаты зачётов</h2>
          {recentExams.length > 0 ? (
            <>
              <Chart options={{
                chart: { type: 'bar', height: 224 },
                series: [{ name: 'Правильные ответы', data: recentExams.map(exam => percent(exam.correct, exam.total)) }],
                colors: ['#e5bb83'],
                grid: { borderColor: '#2d415d' },
                plotOptions: { bar: { columnWidth: '46%', borderRadius: 4 } },
                dataLabels: { enabled: false },
                xaxis: { categories: recentExams.map((_, index) => examNumber(index)) },
                yaxis: { min: 0, max: 100, tickAmount: 4, labels: { formatter: value => `${value}%` } },
                tooltip: {
                  theme: 'dark',
                  y: { formatter: (value, { dataPointIndex }) => {
                    const { correct, total } = recentExams[dataPointIndex];
                    return `${correct} из ${total} · ${value}%`;
                  } },
                },
              }} />
              <details className="chart-details">
                <summary>Баллы по попыткам{exams.length > 8 ? ' · последние 8' : ''}</summary>
                <ol start={firstExamNumber}>
                  {recentExams.map(exam => (
                    <li key={exam.id}>{dateFormat.format(exam.date)} · {exam.correct} из {exam.total}</li>
                  ))}
                </ol>
              </details>
            </>
          ) : <p className="hint chart-empty">График появится после первого зачёта.</p>}
        </section>
      </div>
    </div>
  );
}
