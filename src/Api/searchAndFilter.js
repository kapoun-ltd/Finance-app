export default function searchAndFilter(data, { query = "", searchKeys = [], filters = {} } = {}) {
  const normalize = (v) => String(v ?? "").trim().toLowerCase();
  const q = normalize(query);

  return data.filter((item) => {
    const matchesSearch = !q || searchKeys.some((key) => normalize(item[key]).includes(q));

    const matchesFilters = Object.entries(filters).every(
      ([key, value]) => !value || normalize(item[key]) === normalize(value)
    );

    return matchesSearch && matchesFilters;
  });
}