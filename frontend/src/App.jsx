import React, { useEffect, useState } from 'react'
import Simulator from './components/Simulator'
import ExperimentTable from './components/ExperimentTable'
import { fetchJSON } from './lib/api'

export default function App(){
  const [crops, setCrops] = useState([])
  const [planets, setPlanets] = useState([])
  useEffect(()=>{ (async ()=>{
    try{
      setCrops(await fetchJSON('/crops'))
      setPlanets(await fetchJSON('/planets'))
    }catch(e){ console.error(e) }
  })() },[])
  return (
    <div style={{maxWidth:1100, margin:'30px auto', padding:'0 16px'}}>
      <h1>AstroCrop — Space Farming Simulator</h1>
      <div style={{display:'grid', gridTemplateColumns:'1fr 420px', gap:20}}>
        <div className="card"><Simulator crops={crops} planets={planets} /></div>
        <div className="card"><ExperimentTable /></div>
      </div>
    </div>
  )
}
