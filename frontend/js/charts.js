function createSvgElement(tag, attrs = {}, textContent = null) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (textContent !== null) {
    el.textContent = textContent;
  }
  return el;
}

/**
 * Renders a grouped vertical bar chart as a responsive SVG with zero external CDN dependencies.
 * @param {HTMLElement} container
 * @param {{ categories: string[], series: { name: string, color: string, values: number[] }[], unit?: string, maxValue?: number }} config
 */
export function renderGroupedBarChart(container, config) {
  container.innerHTML = '';

  const width = config.width || (config.categories.length > 4 ? 760 : 560);
  const height = 280;
  const margin = { top: 36, right: 24, bottom: 54, left: 48 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const allValues = config.series.flatMap((s) => s.values);
  const maxVal = config.maxValue || Math.max(1, ...allValues) * 1.15;

  const svg = createSvgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': 'Comparison bar chart'
  });

  // Legend
  let legendX = margin.left;
  config.series.forEach((serie) => {
    svg.appendChild(
      createSvgElement('rect', {
        x: legendX,
        y: 8,
        width: 12,
        height: 12,
        rx: 2,
        fill: serie.color
      })
    );
    svg.appendChild(
      createSvgElement(
        'text',
        {
          x: legendX + 17,
          y: 18,
          'font-size': '11.5',
          'font-weight': '600',
          fill: '#162032'
        },
        serie.name
      )
    );
    legendX += Math.max(120, serie.name.length * 7 + 36);
  });

  // Gridlines & Y-axis ticks
  const tickCount = 4;
  for (let i = 0; i <= tickCount; i += 1) {
    const val = (maxVal / tickCount) * i;
    const y = margin.top + plotH - (val / maxVal) * plotH;
    svg.appendChild(
      createSvgElement('line', {
        x1: margin.left,
        y1: y,
        x2: width - margin.right,
        y2: y,
        stroke: '#dde3ec',
        'stroke-width': 1
      })
    );
    svg.appendChild(
      createSvgElement(
        'text',
        {
          x: margin.left - 8,
          y: y + 4,
          'text-anchor': 'end',
          'font-size': '10.5',
          fill: '#526075'
        },
        Number.isInteger(val) ? String(val) : val.toFixed(1)
      )
    );
  }

  // Bars
  const groupCount = config.categories.length;
  const groupWidth = plotW / groupCount;
  const seriesCount = config.series.length;
  const barWidth = Math.min(34, (groupWidth * 0.66) / seriesCount);
  const groupContentWidth = barWidth * seriesCount + (seriesCount - 1) * 6;

  config.categories.forEach((cat, catIdx) => {
    const groupCenterX = margin.left + groupWidth * catIdx + groupWidth / 2;
    const startX = groupCenterX - groupContentWidth / 2;

    config.series.forEach((serie, sIdx) => {
      const val = serie.values[catIdx] || 0;
      const barH = (val / maxVal) * plotH;
      const x = startX + sIdx * (barWidth + 6);
      const y = margin.top + plotH - barH;

      svg.appendChild(
        createSvgElement('rect', {
          x,
          y,
          width: barWidth,
          height: Math.max(2, barH),
          rx: 4,
          fill: serie.color
        })
      );

      svg.appendChild(
        createSvgElement(
          'text',
          {
            x: x + barWidth / 2,
            y: y - 5,
            'text-anchor': 'middle',
            'font-size': '10.5',
            'font-weight': '600',
            fill: '#162032'
          },
          `${val}${config.unit ? config.unit : ''}`
        )
      );
    });

    svg.appendChild(
      createSvgElement(
        'text',
        {
          x: groupCenterX,
          y: margin.top + plotH + 20,
          'text-anchor': 'middle',
          'font-size': '11',
          'font-weight': '600',
          fill: '#334155'
        },
        cat
      )
    );
  });

  container.appendChild(svg);
}
