import supabase from "../services/supabase";

async function searchTransactions({ query, type, from, to, page = 0 }) {
  const size = 20;
  let request = supabase
    .from("transactions")
    .select("*", { count: "exact" })
    .order("date", { ascending: false })
    .range(page * size, page * size + size - 1);

  const q = query?.replace(/[,()%]/g, "").trim(); // these can break the filter
  if (q) request = request.or(`description.ilike.%${q}%,category.ilike.%${q}%`);
  if (type) request = request.eq("type", type);
  if (from) request = request.gte("date", from);
  if (to) request = request.lte("date", to);

  const { data, count, error } = await request;
  if (error) throw error;
  return { data, count };
}

export default searchTransactions;