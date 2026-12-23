import { Route, Routes } from 'react-router-dom'
import SetupsIndex from './SetupsIndex'
import Focus from './Focus'
import Logbook from './Logbook'
import Coach from './Coach'
import Station from './Station'
import Board from './Board'

export function SetupRoutes() {
  return (
    <Routes>
      <Route path="/setups" element={<SetupsIndex />} />
      <Route path="/setups/focus" element={<Focus />} />
      <Route path="/setups/logbook" element={<Logbook />} />
      <Route path="/setups/coach" element={<Coach />} />
      <Route path="/setups/station" element={<Station />} />
      <Route path="/setups/board" element={<Board />} />
    </Routes>
  )
}
