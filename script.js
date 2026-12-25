'use strict';

// All amounts are stored in whole paise to avoid floating point rounding errors.
const STORAGE_KEY = 'ledger-expense-manager-v1';
const categories = {
  income: ['Salary', 'Freelance', 'Gift', 'Interest', 'Other income'],
  expense: ['Food & groceries', 'Housing', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Education', 'Other']
};
const categoryStyles = {
  'Food & groceries': ['#4a9270', '▤'], Housing: ['#e0bc89', '⌂'], Transport: ['#8297b0', '↔'],
  Shopping: ['#c18b9d', '◇'], Bills: ['#8e83b4', '▧'], Entertainment: ['#e0a35c', '♪'],
  Health: ['#6fa9ad', '+'], Education: ['#9f8b60', '▣'], Other: ['#a9b4af', '…'],
  Salary: ['#4a9270', '₹'], Freelance: ['#8297b0', '✧'], Gift: ['#c18b9d', '☆'],
  Interest: ['#4a9270', '%'], 'Other income': ['#a9b4af', '₹']
};
const $ = id => document.getElementById(id);
const money = paise => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0
}).format(paise / 100);
const shortMoney = paise => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1
}).format(paise / 100);

function localDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
const currentMonth = localDate().slice(0,7);
function monthDate(month) {
  const [y,m] = month.split('-').map(Number);
  return new Date(y, m-1, 1);
}
function monthLabel(month, format = 'long') {
  return monthDate(month).toLocaleDateString('en-IN', { month: format, year: 'numeric' });
}
function prettyDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
}
function id() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
}
function seedData() {
  const today = new Date().getDate();
  const t = (month, day, description, type, category, rupees) => ({
    id: id(), date: month+'-'+String(day).padStart(2,'0'), description, type, category, amount: rupees*100, demo: true
  });
  const days = n => Math.min(n, today);
  let transactions = [
    t(currentMonth,days(1),'Monthly salary','income','Salary',45000),
    t(currentMonth,days(2),'Apartment rent','expense','Housing',12000),
    t(currentMonth,days(5),'Grocery shopping','expense','Food & groceries',2350),
    t(currentMonth,days(7),'Freelance project','income','Freelance',6500),
    t(currentMonth,days(8),'Electricity & internet','expense','Bills',1850),
    t(currentMonth,days(10),'Fuel and commute','expense','Transport',1600),
    t(currentMonth,days(13),'Weekend dining','expense','Food & groceries',1250),
    t(currentMonth,days(16),'Clothing','expense','Shopping',2200)
  ];
  for (let i=5; i>=1; i--) {
    const date=monthDate(currentMonth);
    date.setMonth(date.getMonth()-i);
    const m=localDate(date).slice(0,7);
    transactions.push(t(m,1,'Monthly salary','income','Salary', [0,42000,45000,38000,42000,39000][i]));
    transactions.push(t(m,3,'Monthly rent','expense','Housing',12000));
    transactions.push(t(m,16,'Monthly groceries','expense','Food & groceries',[0,14000,9000,12000,6500,9000][i]));
  }
  return {transactions, budgets:{[currentMonth]:2800000}, demoBudget:currentMonth};
}
function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.transactions) && parsed.budgets && typeof parsed.budgets === 'object') {
        parsed.transactions = parsed.transactions.filter(t => t && typeof t.id==='string' && typeof t.description==='string' &&
          typeof t.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && categories[t.type]?.includes(t.category) &&
          Number.isSafeInteger(t.amount) && t.amount > 0);
        return parsed;
      }
    }
  } catch (error) {
    $('storageWarning').hidden = false;
  }
  return seedData();
}
let state=load(), selectedMonth=currentMonth, editingId=null, toastTimer;
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); $('storageWarning').hidden = true; }
  catch (error) { $('storageWarning').hidden = false; }
}
function notify(message) {
  $('toast').textContent=message; $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=> $('toast').classList.remove('show'),2500);
}
function setMonth(month) {
  if (!/^\d{4}-\d{2}$/.test(month)) return;
  selectedMonth=month; $('monthFilter').value=month; render();
}
function monthly(month = selectedMonth) {
  return state.transactions.filter(t=>t.date.startsWith(month+'-'));
}
function totals(list) {
  return list.reduce((acc,t)=>{acc[t.type]+=t.amount;return acc;},{income:0,expense:0});
}
function el(tag,className,text) {
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!==undefined)node.textContent=text;
  return node;
}
function renderSummary(list) {
  const {income,expense}=totals(list);
  $('incomeValue').textContent=money(income);
  $('expenseValue').textContent=money(expense);
  $('balanceValue').textContent=money(income-expense);
  $('countValue').textContent=list.length.toLocaleString('en-IN');
}
function renderChart() {
  const data=[];
  for(let index=5;index>=0;index--) {
    const date=monthDate(selectedMonth);
    date.setMonth(date.getMonth()-index);
    const month=localDate(date).slice(0,7);
    data.push({month,...totals(monthly(month)),label:date.toLocaleDateString('en-IN',{month:'short'})});
  }
  const max=Math.max(10000,...data.flatMap(d=>[d.income,d.expense]));
  const unit=Math.pow(10,Math.floor(Math.log10(max/100)))*100;
  const ceiling=Math.ceil(max/(unit/2))*(unit/2);
  const root=$('cashFlow'), axis=el('div','axis'), plot=el('div','plot'), labels=el('div','chart-labels');
  for(let i=4;i>=0;i--)axis.append(el('span','',shortMoney(ceiling*i/4)));
  for(const d of data) {
    const group=el('div','bar-group');
    group.title=monthLabel(d.month)+': Income '+money(d.income)+', Expenses '+money(d.expense);
    for(const kind of ['income','expense']){
      const bar=el('div','bar '+kind);
      bar.style.height=(d[kind]/ceiling*100)+'%';
      group.append(bar);
    }
    plot.append(group);labels.append(el('span',d.month===selectedMonth?'selected':'',d.label));
  }
  root.replaceChildren(axis,plot,labels);
  root.setAttribute('role','img');
  root.setAttribute('aria-label',data.map(d=>monthLabel(d.month)+': income '+money(d.income)+', expenses '+money(d.expense)).join('; '));
}
function renderSpending(list) {
  const expenses=list.filter(t=>t.type==='expense'), total=totals(list).expense;
  const sums={};
  for(const t of expenses)sums[t.category]=(sums[t.category]||0)+t.amount;
  const items=Object.entries(sums).sort((a,b)=>b[1]-a[1]);
  $('donutTotal').textContent=money(total);
  $('donut').setAttribute('aria-label',total ? 'Expenses by category: '+items.map(([cat,n])=>cat+' '+money(n)).join(', ') : 'No expenses');
  let angle=0, segs=[];
  const fragment=document.createDocumentFragment();
  for(const [cat,amount] of items) {
    const color=categoryStyles[cat][0], end=angle+amount/total*360;
    segs.push(color+' '+angle+'deg '+end+'deg');angle=end;
    const row=el('div','category-row'), dot=el('i');
    dot.style.background=color;
    row.append(dot,el('span','',cat),el('strong','',money(amount)));
    fragment.append(row);
  }
  if(!items.length)fragment.append(el('p','muted','No expenses this month.'));
  $('categoryList').replaceChildren(fragment);
  $('donut').style.background=segs.length ? 'conic-gradient('+segs.join(',')+')' : '#e9ede9';
}
function renderBudget(spent) {
  const budget=Number(state.budgets[selectedMonth])||0, remaining=budget-spent;
  $('budgetSpent').textContent=money(spent)+' spent';
  $('budgetLimit').textContent=budget?money(budget)+' limit':'No limit set';
  $('budgetMessage').textContent=!budget?'Set a spending limit for this month.':
    remaining>=0 ? money(remaining)+' remaining · '+Math.round(spent/budget*100)+'% used' : money(-remaining)+' over budget';
  $('budgetBtn').textContent=budget?'Edit budget':'Set budget';
  const percent=budget?Math.min(100,spent/budget*100):0;
  $('budgetFill').style.width=percent+'%';$('budgetFill').classList.toggle('over', budget>0&&spent>budget);
  $('budgetProgress').setAttribute('aria-valuenow',String(Math.round(percent)));
  $('budgetProgress').setAttribute('aria-valuetext',budget?Math.round(spent/budget*100)+'% used':'No budget set');
}
function displayList() {
  const query=$('searchInput').value.trim().toLowerCase(), type=$('typeFilter').value, category=$('categoryFilter').value;
  return monthly().filter(t=>(type==='all'||t.type===type)&&(category==='all'||t.category===category)&&
    (t.description+' '+t.category).toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date));
}
function renderTransactions() {
  const list=displayList(), fragment=document.createDocumentFragment();
  for(const transaction of list) {
    const row=el('tr'), desc=el('td'), descWrap=el('div','description-cell');
    const symbol=el('span','category-icon',categoryStyles[transaction.category][1]);symbol.setAttribute('aria-hidden','true');
    symbol.style.color=categoryStyles[transaction.category][0];
    descWrap.append(symbol,el('span','description-text',transaction.description));desc.append(descWrap);
    const type=el('td');type.append(el('span','type-pill '+transaction.type,transaction.type==='income'?'Income':'Expense'));
    const amount=el('td','amount-col '+transaction.type);amount.append(el('strong','',(transaction.type==='income'?'+':'−')+money(transaction.amount)));
    const actionsCell=el('td'), actions=el('div','row-actions');
    const edit=el('button','icon-btn','✎');edit.type='button';edit.title='Edit '+transaction.description;edit.setAttribute('aria-label',edit.title);
    edit.addEventListener('click',()=>openTransaction(transaction));
    const del=el('button','icon-btn delete-btn','×');del.type='button';del.title='Delete '+transaction.description;del.setAttribute('aria-label',del.title);
    del.addEventListener('click',()=>{
      if(confirm('Delete "'+transaction.description+'"?')){
        state.transactions=state.transactions.filter(t=>t.id!==transaction.id);
        save();render();notify('Transaction deleted.');
      }
    });
    actions.append(edit,del);actionsCell.append(actions);
    row.append(desc,el('td','',transaction.category),el('td','',prettyDate(transaction.date)),type,amount,actionsCell);
    fragment.append(row);
  }
  $('transactionRows').replaceChildren(fragment);
  $('emptyState').hidden=!!list.length;
  $('tableFooter').textContent='Showing '+list.length+' of '+monthly().length+' transactions';
  $('transactionCaption').textContent=monthLabel(selectedMonth)+' · Manage your activity';
}
function render() {
  const list=monthly();
  renderSummary(list);renderChart();renderSpending(list);renderBudget(totals(list).expense);renderTransactions();
  $('demoBanner').hidden=!state.transactions.some(t=>t.demo)&&!state.demoBudget;
}
function populateCategory(type, selected) {
  $('category').replaceChildren(...categories[type].map(c=>new Option(c,c)));
  if(selected&&categories[type].includes(selected))$('category').value=selected;
}
function openTransaction(t=null) {
  editingId=t?.id||null;
  $('transactionForm').reset();$('description').setCustomValidity('');$('dialogTitle').textContent=t?'Edit transaction':'Add transaction';
  $('transactionType').value=t?.type||'expense';populateCategory($('transactionType').value,t?.category);
  $('description').value=t?.description||'';
  $('amount').value=t?t.amount/100:'';
  $('date').value=t?.date||(selectedMonth===currentMonth?localDate():selectedMonth+'-01');
  $('transactionDialog').showModal();
}
$('transactionType').addEventListener('change',()=>populateCategory($('transactionType').value));
$('transactionForm').addEventListener('submit',event=>{
  event.preventDefault();
  const description=$('description').value.trim(), amount=Math.round(Number($('amount').value)*100);
  if(!description){$('description').setCustomValidity('Enter a description.');$('description').reportValidity();return;}
  if(!Number.isSafeInteger(amount)||amount<=0)return;
  const t={id:editingId||id(),type:$('transactionType').value,description,amount,date:$('date').value,category:$('category').value,demo:false};
  const oldIndex=state.transactions.findIndex(item=>item.id===editingId);
  if(oldIndex>=0)state.transactions[oldIndex]=t;else state.transactions.push(t);
  save();$('transactionDialog').close();
  $('searchInput').value='';$('typeFilter').value='all';$('categoryFilter').value='all';
  setMonth(t.date.slice(0,7));notify(oldIndex>=0?'Transaction updated.':'Transaction added.');
});
$('description').addEventListener('input',()=> $('description').setCustomValidity(''));
$('addBtn').addEventListener('click',()=>openTransaction());
$('addTableBtn').addEventListener('click',()=>openTransaction());
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
$('budgetBtn').addEventListener('click',()=>{
  $('budgetDialogMonth').textContent=monthLabel(selectedMonth);
  $('budgetInput').value=state.budgets[selectedMonth]?state.budgets[selectedMonth]/100:'';
  $('budgetDialog').showModal();
});
$('budgetForm').addEventListener('submit',event=>{
  event.preventDefault();
  const amount=Math.round(Number($('budgetInput').value)*100);
  if(!Number.isSafeInteger(amount)||amount<0)return;
  if(amount===0)delete state.budgets[selectedMonth];else state.budgets[selectedMonth]=amount;
  if(state.demoBudget===selectedMonth)delete state.demoBudget;
  save();$('budgetDialog').close();render();notify('Budget saved.');
});
$('monthFilter').addEventListener('change',()=>setMonth($('monthFilter').value));
for(const cat of Object.values(categories).flat())$('categoryFilter').append(new Option(cat,cat));
$('searchInput').addEventListener('input',renderTransactions);
$('typeFilter').addEventListener('change',renderTransactions);
$('categoryFilter').addEventListener('change',renderTransactions);
$('clearDemo').addEventListener('click',()=>{
  if(!confirm('Remove all sample transactions and the sample budget? Your own entries will be kept.'))return;
  state.transactions=state.transactions.filter(t=>!t.demo);
  if(state.demoBudget){delete state.budgets[state.demoBudget];delete state.demoBudget;}
  save();render();notify('Sample data removed.');
});
function csvCell(value) {
  let s=String(value);
  if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s; // Protect spreadsheet imports from formula injection.
  return '"'+s.replaceAll('"','""')+'"';
}
$('exportBtn').addEventListener('click',()=>{
  const list=monthly().sort((a,b)=>b.date.localeCompare(a.date));
  if(!list.length){notify('Nothing to export for this month.');return;}
  const header=['Date','Description','Category','Type','Amount (INR)'];
  const rows=list.map(t=>[t.date,t.description,t.category,t.type,(t.amount/100).toFixed(2)]);
  const csv='\uFEFF'+[header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
  const a=document.createElement('a');a.href=url;a.download='ledger-'+selectedMonth+'.csv';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Monthly CSV prepared.');
});
document.querySelectorAll('.nav-item').forEach(link=>link.addEventListener('click',()=>{
  document.querySelectorAll('.nav-item').forEach(item=>item.classList.toggle('active',item===link));
}));
$('monthFilter').value=selectedMonth;
save();
render();
