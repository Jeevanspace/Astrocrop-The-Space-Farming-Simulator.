import React, { useEffect, useState } from 'react'
import { fetchJSON, fetchRaw } from '../lib/api'

function downloadCSV(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function ExperimentTable(){
  const [rows, setRows] = useState([])
  const load = async()=>{ try{ setRows(await fetchJSON('/experiments')) }catch(e){ console.error(e) } }
  useEffect(()=>{ load() },[])

  const exportAll = async()=>{
    try{
      const csv = await fetchRaw('/experiments/export/csv')
      downloadCSV('all_experiments.csv', csv)
    }catch(e){ alert('Export failed: '+e.message) }
  }

  return (
    <div>
      <h2>Saved Experiments</h2>
      <div style={{display:'flex', gap:8}}>
        <button className='btn' onClick={load}>Reload</button>
        <button className='btn' onClick={exportAll}>Export All CSV</button>
      </div>
      <div style={{marginTop:10}}>
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Crop</th><th>Planet</th><th>Score</th></tr></thead>
          <tbody>{rows.map(r=>(<tr key={r.id}><td>{r.id}</td><td>{r.name}</td><td>{r.crop_id}</td><td>{r.planet_id}</td><td>{r.results?.viability_score}</td></tr>))}</tbody>
        </table>
      </div>
    </div>
  )
}
