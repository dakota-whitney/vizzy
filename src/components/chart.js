import { Chart } from "chart.js/auto";

// Get the Y axis maximum by identifying the 90th percentile value
function maxByPercentile(yVals, p = 0.90) {
    if (!yVals.length) return undefined;
    yVals.sort((a, b) => a - b)

    const n = yVals.length - 1;
    p = Math.floor(p * n);

    let idx = Math.max(0, p);
    idx = Math.min(n, idx);

    return yVals[idx];
}

// Define a class for creating charts that have an X and Y axis
export class XYChart {

    // Get chart.js config object for the chart type and return a new chart
    constructor({ root, x, y, type, label }) {
        const config = this[type](x, y);
        config.type = type;
        config.data.datasets[0].label = label;
        return new Chart(root, config);
    }

    // Return the chart.js config object for a bar chart
    bar(x, y) {
        const datasets = [
            {
                data: y
            }
        ];
        const options = {
            scales: {
                y: {
                    max: maxByPercentile(y)
                }
            }
        };
        const data = { labels: x, datasets };
        return { data, options };
    }

    // Return the chart.js config object for a line chart
    line(x, y) {
        const datasets = [
            {
                data: y
            }
        ];
        const data = { labels: x, datasets };
        return { data };
    }
}