import { useState, useEffect } from 'react';
import supabase from "../services/supabase";

export default function useTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('transactions')
      .select('date, type, amount')
      .order('date')
      .then(({ data, error }) => {
        if (!error) setTransactions(data);
        setLoading(false);
      });
  }, []);

  return { transactions, loading };
}