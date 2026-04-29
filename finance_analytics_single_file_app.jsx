import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
FIXES APPLIED
1. Removed lucide-react completely (build failed fetching CDN icons).
2. Replaced icons with inline Unicode/SVG-safe text symbols.
3. Added SSR-safe localStorage access guards.
4. Added data sanitization on import.
5. Added lightweight self-tests (console assertions).
*/

const COLORS = ["#10b981", "#ef4444", "#3b82f6", "#8b5cf6", "#f59e0b"];

const defaultData = {
 incomes: [
   { id: 1, name: "Аванс", amount: 26000 },
   { id: 2, name: "Зарплата", amount: 0 },
 ],
 expenses: [
   { id: 11, name: "Интернет", amount: 1090, limit: 1800 },
   { id: 12, name: "Развлечения", amount: 1685, limit: 2000 },
   { id: 13, name: "Продукты", amount: 5606, limit: 10000 },
 ],
 savings: 0, // теперь копилка авторасчетная
};

function uid(){
 return Date.now()+Math.floor(Math.random()*10000)
}

function safeNumber(v){
 const n = Number(v);
 return Number.isFinite(n) ? n : 0;
}

function sanitizeData(raw){
 if(!raw || typeof raw !== 'object') return defaultData;
 return {
   incomes: Array.isArray(raw.incomes) ? raw.incomes.map(x=>(
     {id:x.id||uid(),name:x.name||'Доход',amount:safeNumber(x.amount)}
   )) : defaultData.incomes,
   expenses: Array.isArray(raw.expenses) ? raw.expenses.map(x=>(
     {
       id:x.id||uid(),
       name:x.name||'Расход',
       amount:safeNumber(x.amount),
       limit:safeNumber(x.limit)
     }
   )) : defaultData.expenses,
   savings:safeNumber(raw.savings)
 }
}

function TinyIcon({symbol}){
 return <span className="inline-flex mr-2 font-bold">{symbol}</span>
}

function EditableTable({title,rows,setRows,expenseMode}){

 function update(id,field,value){
  setRows(rows.map(r=>
   r.id===id
    ? {...r,[field]:field==='name'?value:safeNumber(value)}
    : r
  ))
 }

 function addRow(){
  setRows([
   ...rows,
   expenseMode
    ? {id:uid(),name:'Новая категория',amount:0,limit:0}
    : {id:uid(),name:'Новый доход',amount:0}
  ])
 }

 return (
<Card className="rounded-3xl shadow-xl">
<CardContent className="p-5">
<div className="flex justify-between items-center mb-4">
<h2 className="text-xl font-bold">{title}</h2>
<Button onClick={addRow}>
<TinyIcon symbol="＋"/>Добавить
</Button>
</div>

<table className="w-full text-sm">
<thead>
<tr className="border-b">
<th className="text-left p-2">Категория</th>
<th className="text-left p-2">Сумма</th>
{expenseMode && <th className="text-left p-2">Лимит</th>}
<th></th>
</tr>
</thead>
<tbody>
{rows.map(item=>{
 const over=item.limit && item.amount>item.limit;
 return (
<tr key={item.id} className="border-b">
<td className="p-2">
<input
className="w-full border rounded-xl p-2"
value={item.name}
onChange={e=>update(item.id,'name',e.target.value)}
/>
</td>
<td className="p-2">
<input
type="number"
className={`w-full border rounded-xl p-2 ${over?'border-red-500':''}`}
value={item.amount}
onChange={e=>update(item.id,'amount',e.target.value)}
/>
</td>
{expenseMode && (
<td className="p-2">
<input
type="number"
className="w-full border rounded-xl p-2"
value={item.limit}
onChange={e=>update(item.id,'limit',e.target.value)}
/>
</td>
)}
<td>
<Button
variant="ghost"
onClick={()=>setRows(rows.filter(r=>r.id!==item.id))}
>
✕
</Button>
</td>
</tr>
)
})}
</tbody>
</table>
</CardContent>
</Card>
 )
}

function StatCard({title,value}){
return (
<Card className="rounded-3xl shadow-xl">
<CardContent className="p-6">
<div className="text-slate-500">{title}</div>
<div className="text-3xl font-bold mt-3">
{Number(value).toLocaleString('ru-RU')} ₽
</div>
</CardContent>
</Card>
)
}

export default function FinanceDashboard(){
 const [data,setData]=useState(defaultData);

 useEffect(()=>{
  if(typeof window==='undefined') return;
  try{
   const saved=window.localStorage.getItem('finance_app_data');
   if(saved) setData(sanitizeData(JSON.parse(saved)));
  }catch(e){
   console.warn('storage read fail',e)
  }
 },[])

 useEffect(()=>{
  if(typeof window==='undefined') return;
  window.localStorage.setItem(
   'finance_app_data',
   JSON.stringify(data)
  );
 },[data])

 const incomeTotal=useMemo(
 ()=>data.incomes.reduce((s,x)=>s+x.amount,0),
 [data]
 )

 const expenseTotal=useMemo(
 ()=>data.expenses.reduce((s,x)=>s+x.amount,0),
 [data]
 )

 const balance=incomeTotal-expenseTotal;

 const autoSavings=Math.max(balance,0);

 const pieData=[
 {name:'Доходы',value:incomeTotal},
 {name:'Расходы',value:expenseTotal},
 {name:'Копилка',value:autoSavings}
 ]

 function exportData(){
  const blob=new Blob([
   JSON.stringify(data,null,2)
  ],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='finance-data.json'
  a.click()
 }

 function importData(e){
  const file=e.target.files?.[0]
  if(!file) return
  const reader=new FileReader()
  reader.onload=(ev)=>{
   try{
    setData(
      sanitizeData(
        JSON.parse(ev.target.result)
      )
    )
   }catch{
    alert('Некорректный JSON файл')
   }
  }
  reader.readAsText(file)
 }

 return (
<div className="min-h-screen bg-slate-100 p-6">
<motion.div
initial={{opacity:0,y:15}}
animate={{opacity:1,y:0}}
className="max-w-7xl mx-auto space-y-6"
>

<div className="grid md:grid-cols-4 gap-4">
<StatCard title="Доходы" value={incomeTotal}/>
<StatCard title="Расходы" value={expenseTotal}/>
<StatCard title="Баланс" value={balance}/>

<Card className="rounded-3xl shadow-xl">
<CardContent className="p-6">
<div className="font-semibold mb-3">🐷 Копилка (автоматически)</div>
<div className="text-3xl font-bold">
{Number(autoSavings).toLocaleString('ru-RU')} ₽
</div>
<div className="text-sm text-slate-500 mt-2">
Доходы − Расходы = автоматически идет в копилку
</div>
</CardContent>
</Card>
</div>

<div className="flex gap-3 flex-wrap">
<Button onClick={exportData}>
<TinyIcon symbol="↓"/>Экспорт
</Button>

<label className="cursor-pointer bg-white px-4 py-2 rounded-2xl shadow inline-flex items-center">
<TinyIcon symbol="↑"/>Импорт
<input hidden type="file" accept="application/json" onChange={importData}/>
</label>

<Button variant="outline" onClick={()=>setData(defaultData)}>
Сбросить
</Button>
</div>

<div className="grid lg:grid-cols-2 gap-6">
<EditableTable
 title="Доходы"
 rows={data.incomes}
 setRows={(rows)=>setData({...data,incomes:rows})}
/>

<EditableTable
 title="Расходы"
 expenseMode
 rows={data.expenses}
 setRows={(rows)=>setData({...data,expenses:rows})}
/>
</div>

<div className="grid lg:grid-cols-2 gap-6">
<Card className="rounded-3xl shadow-xl">
<CardContent className="p-6">
<h2 className="text-2xl font-bold mb-4">Аналитика</h2>
<div className="h-96">
<ResponsiveContainer width="100%" height="100%">
<PieChart>
<Pie data={pieData} dataKey="value" outerRadius={120} label>
{pieData.map((x,i)=>(
<Cell key={i} fill={COLORS[i%COLORS.length]}/>
))}
</Pie>
<Tooltip/>
</PieChart>
</ResponsiveContainer>
</div>
</CardContent>
</Card>

<Card className="rounded-3xl shadow-xl">
<CardContent className="p-6">
<h2 className="text-2xl font-bold mb-4">Расходы по категориям</h2>
<div className="h-96">
<ResponsiveContainer width="100%" height="100%">
<BarChart data={data.expenses}>
<CartesianGrid strokeDasharray="3 3"/>
<XAxis dataKey="name"/>
<YAxis/>
<Tooltip/>
<Bar dataKey="amount"/>
</BarChart>
</ResponsiveContainer>
</div>
</CardContent>
</Card>
</div>

<Card className="rounded-3xl shadow-xl">
<CardContent className="p-6">
<h3 className="text-xl font-bold mb-3">Возможности расширения</h3>
<ul className="list-disc ml-6 space-y-2">
<li>Месячные бюджеты</li>
<li>Прогноз накоплений</li>
<li>Копилка динамически меняется при каждом расходе</li>
<li>Категории по тегам</li>
<li>PWA как приложение</li>
</ul>
</CardContent>
</Card>

</motion.div>
</div>
 )
}

/* Basic self-tests */
console.assert(safeNumber('20')===20,'safeNumber failed');
console.assert(sanitizeData(null).incomes.length>0,'sanitize default failed');
console.assert(
 sanitizeData({savings:'50'}).savings===50,
 'sanitize numeric coercion failed'
);

/*
If using package manager:
npm install recharts framer-motion
No lucide-react needed anymore.
*/
