import React, { useState, useRef, useEffect } from 'react'
import { fetchJSON } from '../lib/api'
import Plant3D from './Plant3D'
import { motion } from 'framer-motion'

function downloadCSV(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function toCSVFromTimeseries(timeseries) {
  const rows = [['day','biomass','stress','notes']];
  timeseries.forEach(t=> rows.push([t.day,t.biomass,t.stress, (t.notes||'')]));
  return rows.map(r=> r.map(v=> typeof v==='string' && v.includes(',')? '"'+v+'"': v).join(',')).join('\n');
}

export default function Simulator({ crops, planets }){
  const [cropId, setCropId] = useState('')
  const [planetId, setPlanetId] = useState('')
  const [days, setDays] = useState(90)
  const [light, setLight] = useState(14)
  const [tempDay, setTempDay] = useState(22)
  const [tempNight, setTempNight] = useState(16)
  const [pressure, setPressure] = useState(101)
  const [co2, setCO2] = useState(1200)
  const [soilPh, setSoilPh] = useState(6.5)
  const [water, setWater] = useState(5.0)
  const [backup, setBackup] = useState(8)
  const [heatN, setHeatN] = useState(2)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const canvasRef = useRef(null)

  const run = async()=>{
    if(!cropId||!planetId){ alert('Choose crop and planet'); return }
    setLoading(true)
    const body = {
      crop_id: Number(cropId), planet_id: Number(planetId), days: Number(days),
      params: { light_hours: Number(light), gh_temp_day: Number(tempDay), gh_temp_night: Number(tempNight), pressure_kpa: Number(pressure), co2_ppm: Number(co2), soil_ph: Number(soilPh), water_mm_day: Number(water), backup_kwh: Number(backup), heat_kwh_per_night: Number(heatN) }
    }
    try{
      const r = await fetchJSON('/simulate', { method:'POST', body: JSON.stringify(body) })
      setResult(r)
    }catch(e){ alert('Simulation failed: '+e.message) }finally{ setLoading(false) }
  }

  const save = async()=>{
    if(!result) return alert('Run simulation first')
    const name = prompt('Experiment name?') || 'Untitled'
    const body = { name, crop_id: Number(cropId), planet_id: Number(planetId), params: { light_hours: Number(light), gh_temp_day: Number(tempDay), gh_temp_night: Number(tempNight), pressure_kpa: Number(pressure), co2_ppm: Number(co2), soil_ph: Number(soilPh), water_mm_day: Number(water), backup_kwh: Number(backup), heat_kwh_per_night: Number(heatN) }, results: result }
    try{ await fetchJSON('/experiments', { method:'POST', body: JSON.stringify(body) }); alert('Saved!') }catch(e){ alert('Save failed: '+e.message) }
  }

  useEffect(()=>{ // draw chart when result updates
    const c = canvasRef.current; if(!c || !result) return
    const ctx = c.getContext('2d'); const w=c.width, h=c.height; ctx.clearRect(0,0,w,h)
    const margin = 30; const plotW = w-2*margin, plotH=h-2*margin
    ctx.strokeStyle = '#3f8'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(margin,margin); ctx.lineTo(margin,margin+plotH); ctx.lineTo(margin+plotW,margin+plotH); ctx.stroke()
    const xs = result.timeseries.map(t=>t.day); const ys = result.timeseries.map(t=>t.biomass)
    const maxY = Math.max(...ys); const minY = Math.min(...ys)
    const scaleX = plotW/(xs.length-1||1); const scaleY = (maxY-minY)||1
    ctx.strokeStyle='#2f67ff'; ctx.lineWidth=2; ctx.beginPath()
    ys.forEach((val,i)=>{ const x=margin+i*scaleX; const y = margin+plotH - ((val-minY)/scaleY)*plotH; if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y) })
    ctx.stroke()
    ctx.fillStyle='#9fd'; ctx.font='12px sans-serif'; ctx.fillText('Biomass over time', margin, 16)
    ctx.fillStyle='#9fd'; ctx.fillText('Day', margin+plotW/2, h-6); ctx.fillText(maxY.toFixed(3), 4, margin+6); ctx.fillText(minY.toFixed(3), 4, margin+plotH)
  }, [result])

  const exportCurrentCSV = ()=>{
    if(!result) return alert('No result')
    const csv = toCSVFromTimeseries(result.timeseries)
    downloadCSV('experiment_timeseries.csv', csv)
  }

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.6}} style={{padding:10}}>
      <h2>Run Simulation</h2>
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10}}>
        <div><label>Crop<select value={cropId} onChange={e=>setCropId(e.target.value)}><option value=''>Select...</option>{crops.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
        <div><label>Planet<select value={planetId} onChange={e=>setPlanetId(e.target.value)}><option value=''>Select...</option>{planets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div>
        <div><label>Days<input type='number' value={days} onChange={e=>setDays(e.target.value)} /></label></div>
        <div><label>Light (h)<input type='number' value={light} onChange={e=>setLight(e.target.value)} /></label></div>
        <div><label>GH Temp Day<input type='number' value={tempDay} onChange={e=>setTempDay(e.target.value)} /></label></div>
        <div><label>GH Temp Night<input type='number' value={tempNight} onChange={e=>setTempNight(e.target.value)} /></label></div>
        <div><label>Pressure<input type='number' value={pressure} onChange={e=>setPressure(e.target.value)} /></label></div>
        <div><label>CO2<input type='number' value={co2} onChange={e=>setCO2(e.target.value)} /></label></div>
        <div><label>Soil pH<input type='number' step='0.1' value={soilPh} onChange={e=>setSoilPh(e.target.value)} /></label></div>
        <div><label>Water(mm/day)<input type='number' step='0.1' value={water} onChange={e=>setWater(e.target.value)} /></label></div>
        <div><label>Backup kWh<input type='number' step='0.1' value={backup} onChange={e=>setBackup(e.target.value)} /></label></div>
        <div><label>Heat kWh/night<input type='number' step='0.1' value={heatN} onChange={e=>setHeatN(e.target.value)} /></label></div>
      </div>

      <div style={{marginTop:12, display:'flex', gap:8}}>
        <button className='btn' onClick={run} disabled={loading}>{loading?'Running...':'Simulate'}</button>
        <button className='btn' onClick={save} disabled={!result}>Save Experiment</button>
        <button className='btn' onClick={exportCurrentCSV} disabled={!result}>Export CSV (current)</button>
      </div>

      <div style={{display:'flex', gap:12, marginTop:12, alignItems:'flex-start'}}>
        <div style={{flex:1, minHeight:380}}>
          {result && (
            <div style={{marginTop:12}} className='card'>
              <h3>Viability Score: {result.viability_score}</h3>
              <canvas ref={canvasRef} width={800} height={260} style={{width:'100%', height:260, background:'#061020', borderRadius:6}} />
              <div style={{maxHeight:240, overflowY:'auto', marginTop:8}}>
                <table><thead><tr><th>Day</th><th>Biomass</th><th>Stress</th><th>Notes</th></tr></thead>
                <tbody>{result.timeseries.map(r=>(<tr key={r.day}><td>{r.day}</td><td>{r.biomass}</td><td>{r.stress}</td><td>{r.notes||''}</td></tr>))}</tbody></table>
              </div>
            </div>
          )}
        </div>

        <div style={{width:360}}>
          <div className='card' style={{padding:12}}>
            <h4>Plant Preview (3D)</h4>
            <Plant3D
              biomass={result?.timeseries?.slice(-1)[0]?.biomass || 0.1}
              stress={result?.timeseries?.slice(-1)[0]?.stress || 1.0}
              planet={planets.find(p => String(p.id) === String(planetId))}
            />
            <p style={{fontSize:12, color:'#9fd', marginTop:8}}>3D preview updates after simulation. Rotate view with mouse. Scene adapts to selected planet.</p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
