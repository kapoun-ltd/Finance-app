import React, { useState, useEffect } from 'react';
import './transactions.css';
import { toast } from "react-toastify";
import Sidebar from '../components/Sidebar.jsx';
import supabase from '../services/supabase';
import * as XLSX from 'xlsx';
import exportToExcel from './export.jsx'
import { addTransaction, fetchTransactions , deletetransaction } from "../Api/transaction";
import {
    Box,
    Typography,
    TextField,
    Button,
    Stack,
    Modal
} from "@mui/material";

import searchTransactions from '../Api/searchAndFilter.js'

function Transactions() {
    const [incomeTotal, setIncomeTotal] = useState(0);
    const [investmentTotal, setInvestmentTotal] = useState(0);
    const [expenceTotal, setExpenceTotal] = useState(0);
    const [savingTotal, setSavingTotal] = useState(0);
    const [type, setType] = useState("");
    const [transactions, setTransactions] = useState([]);
    const [balance, setBalance] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [date, setDate] = useState("");
    const [insight, setInsight] = useState(""); 
    const [category, setCategory] = useState("");
    const [open, setOpen] = useState(false);
    const[close, setClose] = useState(false);
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [transactionFormVisible, setTransactionFormVisible] = useState(false);
    // const [analyzeSpending, setAnalyzeSpending] = useState(false);
    const [formData, setFormData] = useState({
        description: "",
        amount: "",
        type: "",
        category: "",
        account: "",
        method: "",
        date: "",
        user_id: ""
    });

    const toTitleCase = (str = "") =>
  str.toLowerCase().replace(/(^|\s)\S/g, (char) => char.toUpperCase());

    const filteredTransactions = type
        ? transactions.filter((tx) => tx.type === type)
        : transactions;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value
        }));
    };

    const handleOpen = () => setTransactionFormVisible(true);
const handleClose = () => setTransactionFormVisible(false);
const modalStyle = {
  position: "absolute", top: "50%", left: "50%",
  transform: "translate(-50%, -50%)",
  width: 400, maxWidth: "90%", bgcolor: "background.paper", p: 3, borderRadius: 2,
};

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const newTransaction = await addTransaction(formData);

            if (newTransaction) {
                setTransactions(prev => [newTransaction, ...prev]);
                toast.success("Transaction Added Successfully 💰");

                if (formData.type === "Expense" && Number(formData.amount) > 10000) {
                    toast.warning("Large expense detected ⚠️");
                }
                if (formData.type === "Investment") {
                    toast.info("Investment added 📈");
                }
                if (formData.type === "Saving") {
                    toast.success("Savings growing nicely 🚀");
                }

                setFormData({
                    description: "",
                    amount: "",
                    type: "",
                    category: "",
                    account: "",
                    method: "",
                    date: "",
                    user_id: ""
                });
            } else {
                toast.error("Failed to add transaction");
            }
        } catch (error) {
            console.error(error);
            toast.error("Something went wrong 🚨");
        }
    };

    // FIXED: Cleaned up the useEffect execution context
    useEffect(() => {
        const loadTransactions = async () => {
            setLoading(true);
            try {
                const data = await fetchTransactions();

                if (data) {
                    setTransactions(data);

                    const income = data
                        .filter((tx) => tx.type === "Income")
                        .reduce((sum, tx) => sum + Number(tx.amount), 0);

                    const expense = data
                        .filter((tx) => tx.type === "Expense")
                        .reduce((sum, tx) => sum + Number(tx.amount), 0);

                    setIncomeTotal(income);
                    setExpenceTotal(expense);
                    setBalance(income - expense);

                    const investment = data
                        .filter((tx) => tx.type === "Investment")
                        .reduce((sum, tx) => sum + Number(tx.amount), 0);
                    setInvestmentTotal(investment);

                    const saving = data
                        .filter((tx) => tx.type === "Saving")
                        .reduce((sum, tx) => sum + Number(tx.amount), 0);
                    setSavingTotal(saving);

                    // Optional: If your transaction payload includes backend-generated AI insights
                    if (data.insight) {
                        setInsight(data.insight);
                    }
                }
            } catch (err) {
                console.error("Error loading transactions:", err);
                setError("Failed to load transactions.");
            } finally {
                setLoading(false);
            }
        };

        loadTransactions();
        
    }, []);

    const getAISpendingAnalysis = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/ai/analyze-spending", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ transactions })
            });
            const data = await response.json();
            if (data.insight) setInsight(data.insight);
        } catch (err) {
            console.error("AI Insight Error:", err);
        }
    };

    const importFromExcel = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = async (event) => {
    try {
      const data = new Uint8Array(event.target.result);
      const workbook = XLSX.read(data, { type: 'array' });

      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const importedData = XLSX.utils.sheet_to_json(worksheet);

      if (importedData.length === 0) {
        toast.warning("File is empty or unreadable");
        return;
      }

      for (const row of importedData) {
        await addTransaction({
          description: row.Description,
          amount: row.Amount,
          type: row.Type,
          account: row.Account,
          method: row.Method,
          date: row.Date,
        });
      }

      const updated = await fetchTransactions();
      setTransactions(updated);

      toast.success(`${importedData.length} transactions imported! 📥`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to import file 🚨");
    }
  };

  reader.readAsArrayBuffer(file);
};

useEffect(() => {
        let ignore = false;

        const timer = setTimeout(async () => {
            try {
            const { data } = await searchTransactions({ query, type });
            if (!ignore) setTransactions(data);
            } catch (err) {
            console.error(err);
            if (!ignore) setError("Failed to search transactions.");
            }
        }, 300);

        return () => {
            ignore = true;
            clearTimeout(timer);
        };
        }, [query, type]);


        const handleSelect = (id) => {
    // clicking the same row again unselects it
    setSelectedId((prev) => (prev === id ? null : id));
  };

const handleDelete = async () => {
    if (!selectedId) return;
    if (!window.confirm('Delete this transaction?')) return;

    setDeleting(true);

    const { data, error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', selectedId)
        .select();

    setDeleting(false);

    if (error || !data?.length) {
        alert(error?.message || 'Nothing was deleted. Check your RLS DELETE policy.');
        return;
    }

    setTransactions((prev) => prev.filter((tx) => (tx.id || tx._id) !== selectedId));
    setSelectedId(null);
};

    return (
        <div className='transaction-main-container'>
            <Sidebar />
            <div className='container'>
            <div className="transaction-btn-container">
            <input
                type="file"
                id="import-input"
                accept=".xlsx, .xls, .csv"
                style={{ display: 'none' }}
                onChange={importFromExcel}
            />
                
                   <Button
                className="delete"
                variant="contained"
                onClick={handleOpen}
                sx={{
                    backgroundColor: '#2db44c',
                    color: '#FFFFFF',
                    '&:hover': {
                        backgroundColor: '#0eec64',
                    },
                    borderRadius: '8px',
                    textTransform: 'none',
                    fontWeight: 600,
                    padding: '8px 20px',
                        }}
                    >
                        Add
                    </Button>

                <Button
                className="delete"
                variant="contained"
                onClick={handleDelete}
                sx={{
                    backgroundColor: '#cd2c2c',
                    color: '#FFFFFF',
                    '&:hover': {
                        backgroundColor: '#f61414',
                    },
                    borderRadius: '8px',
                    textTransform: 'none',
                    fontWeight: 600,
                    padding: '8px 20px',
                        }}
                    >
                        Delete
                    </Button>
                
                    <Button
                        className="delete"
                        variant="contained"
                        onClick={() => document.getElementById('import-input').click()}
                        sx={{
                            backgroundColor: '#e4c52c',
                            color: '#FFFFFF',
                            '&:hover': {
                                backgroundColor: '#f4cf17',
                            },
                            borderRadius: '8px',
                            textTransform: 'none',
                            fontWeight: 600,
                            padding: '8px 20px',
                                }}
                            >
                       Import
                    </Button>

                    <Button
                        className="delete"
                        variant="contained"
                        onClick={() => exportToExcel(transactions)}
                        sx={{
                            backgroundColor: '#e4c52c',
                            color: '#FFFFFF',
                            '&:hover': {
                                backgroundColor: '#e4c52c',
                            },
                            borderRadius: '8px',
                            textTransform: 'none',
                            fontWeight: 600,
                            padding: '8px 20px',
                                }}
                            >
                       Export
                    </Button>
                    </div>
                
                <div className='transaction-mini-container'>
                    <div className='transaction-form'>
                        <div className="filer">
                        <input
                            type="search"
                            placeholder="Search transactions..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />

                        <select value={type} onChange={(e) => setType(e.target.value)}>
                            <option value="">All Types</option>
                            <option value="Income">Income</option>
                            <option value="Expense">Expense</option>
                            <option value="Saving">Saving</option>
                            <option value="Investment">Investment</option>
                        </select>

                        <select value={category} onChange={(e) => setCategory(e.target.value)}>
                            <option value="">All Categories</option>
                            {[...new Set(transactions.map((tx) => toTitleCase(tx.category || "")).filter(Boolean))].map((c) => (
                            <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                
                        </div>

                     
                       
            
                     </div>

            <Modal
                 open={transactionFormVisible}
                 onClose={handleClose}
            >
             <Box sx={modalStyle} className="transaction-modal">

            <form onSubmit={handleSubmit} className="transaction-form">

            <div className='transaction-form-title'>
                <Typography variant="h6" gutterBottom>
                    Add New Transaction
                </Typography>
            </div>

            <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                required
            >
                <option value="">Select Type</option>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
                <option value="Saving">Saving</option>
                <option value="Investment">Investment</option>
            </select>

            <input
                type="text"
                list="account"
                placeholder="Account"
                name="account"
                value={formData.account}
                onChange={handleChange}
                required
            />

            <datalist id="account">
                <option value="Main Wallet" />
                <option value="Saving Wallet" />
                <option value="Mpesa" />
                <option value="Bank Account" />
                <option value="Cash" />
                <option value="Card" />
            </datalist>

            <input
                type="number"
                placeholder="Amount"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                required
            />

            <input
                type="text"
                list="method"
                placeholder="Method"
                name="method"
                value={formData.method}
                onChange={handleChange}
                required
            />

            <datalist id="method">
                <option value="Cash" />
                <option value="Card" />
                <option value="Bank Transfer" />
                <option value="Mobile Money" />
            </datalist>

            <input
                type="text"
                list="category"
                placeholder="Category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
            />

            <datalist id="category">
                <option value="Food" />
                <option value="Transportation" />
                <option value="Utilities" />
                <option value="Entertainment" />
                <option value="Shopping" />
                <option value="Salary" />
                <option value="Freelance" />
                <option value="Test" />
                <option value="RENT" />
            </datalist>

            <input
                type="text"
                placeholder="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
            />

            <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
            />

            <button className='trans-btn'>
                Submit
            </button>

                     </form>

                 </Box>
                    </Modal>
                    </div>

                    {!loading && !error && (
                        <div className='transaction-listing' >
                            <h2>Recent Transactions</h2>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Description</th>
                                        <th>Amount</th>
                                        <th>Type</th>
                                        <th>Account</th>
                                        <th>Method</th>
                                    </tr>
                                </thead>
                                <tbody>
    {filteredTransactions.map((tx) => {
        const txId = tx.id || tx._id;
        const isSelected = selectedId === txId;

        return (
            <tr
                key={txId}
                className={isSelected ? 'selected-row' : ''}
                aria-selected={isSelected}
                onClick={() => setSelectedId(isSelected ? null : txId)}
            >
                <td>{new Date(tx.created_at || tx.date).toLocaleString()}</td>
                <td>{toTitleCase(tx.description) || 'No description'}</td>
                <td>{Number(tx.amount).toLocaleString()}</td>
                <td>{toTitleCase(tx.type)}</td>
                <td>{toTitleCase(tx.account)}</td>
                <td>{toTitleCase(tx.method)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                            </table>
                        </div>
                    )}

                </div>

</div>
);
}

export default Transactions;