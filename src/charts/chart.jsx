import Chart from 'react-apexcharts';

// transactions: [{ date: '2025-01-15', type: 'income' | 'expense', amount: 5000 }, ...]
export default function IncomeSpendingChart({ transactions }) {
  const months = {};

  transactions.forEach(({ date, type, amount }) => {
    const key = date.slice(0, 7); // '2025-01'
    if (!months[key]) months[key] = { Income: 0, Expense: 0 };
    months[key][type] += Number(amount);
  });

  const keys = Object.keys(months).sort();

  const series = [
    { name: 'Income', data: keys.map((k) => months[k].Income) },
    { name: 'Spending', data: keys.map((k) => months[k].Expense) },
  ];

  const options = {
    chart: { type: 'area', height: 350, zoom: { enabled: false }, toolbar: { show: false } },
    colors: ['#16a34a', '#dc2626'], // green income, red spending
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2 },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.05 } },
    title: { text: 'Income vs Spending', align: 'left' },
    xaxis: { categories: keys, type: 'category' },
    yaxis: { labels: { formatter: (v) => `KES ${v.toLocaleString()}` } },
    tooltip: { y: { formatter: (v) => `KES ${v.toLocaleString()}` } },
    legend: { horizontalAlign: 'left' },
  };

  return <Chart options={options} series={series} type="area" height={350} />;
}